import {createReadStream} from 'node:fs';
import {realpath, stat} from 'node:fs/promises';
import {extname, relative, resolve, sep, isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DomainError} from '../domain/errors.js';
import {Router} from './router.js';
import {createServer} from 'node:http';

const DEFAULT_PUBLIC_DIRECTORY = fileURLToPath(new URL('../../public', import.meta.url));
const CONTENT_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
    '.webp': 'image/webp',
};

function sendJson(response, status, body){
    response.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'});
    response.end(JSON.stringify(body));
}

function sendError(response, status, code, message){
    sendJson(response, status, {error: {code, message}});
}

async function readJson(request){
    const contentType = request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
    if (contentType !== 'application/json') return undefined;

    let body = '';
    for await (const chunk of request) body += chunk;
    if (!body) return undefined;

    try{
        return JSON.parse(body);
    } catch {
        throw new DomainError('INVALID_JSON', 'The request body is not valid JSON');
    }
}

async function servePublicFile(response, pathname, publicDirectory, method){
    let decodedPathname;
    try{
        decodedPathname = decodeURIComponent(pathname);
    } catch {
       sendError(response, 400, 'INVALID_PATH', 'The request path is invalid');
       return;
    }
    const root = resolve(publicDirectory);
    const requestedPath = resolve(root, `.${decodedPathname === '/' ? '/index.html' : decodedPathname}`);
    const relativePath = relative(root, requestedPath);
    if (isAbsolute(relativePath) || relativePath.startsWith(`..${sep}`) || relativePath === '..'){
        sendError(response, 404, 'NOT_FOUND', 'The requested resource was not found');
        return;
    }

    try{
        const [realRoot, realFile] = await Promise.all([realpath(root), realpath(requestedPath)]);
        const actualRelativePath = relative(realRoot, realFile);
        if (isAbsolute(actualRelativePath) || actualRelativePath.startsWith(`..${sep}`) || actualRelativePath === '..'){
            sendError(response, 404, 'NOT_FOUND', 'The requested resource was not found');
            return;
        }

        const fileStats = await stat(realFile);
        if (!fileStats.isFile()){
            sendError(response, 404, 'NOT_FOUND', 'The requested resource was not found');
            return;
        }
        response.writeHead(200, {'Content-Type': CONTENT_TYPES[extname(realFile)] || 'application/octet-stream'});
        if (method === 'HEAD'){
            response.end();
            return;
        }
        const fileStream = createReadStream(realFile);
        fileStream.on('error', () => {
            if (!response.headersSent) response.destroy();
            else sendError(response, 500, 'INTERNAL_SERVER_ERROR', 'An internal server error occurred');
        })
        fileStream.pipe(response);
    } catch (error) {
        if(error === 'ENOENT' || error.code === 'ENOENT'){
            sendError(response, 404, 'NOT_FOUND', 'The requested resource was not found');
            return;
        } else 
            throw error;
}
}

export function createAppServer({router = new Router(), publicDirectory = DEFAULT_PUBLIC_DIRECTORY} = {}){
    if (!router.match('GET', '/health')){
        router.get('/health', ()=> ({status: 200, body: {status: 'ok'}}));
        }

        return createServer(async (request, response) => {
            try{
                const url = new URL(request.url, 'http://localhost');
                const route = router.match(request.method?? 'GET', url.pathname);
                const body = await readJson(request);
                if (route) {
                    const result = await route.handler({request, body, params: route.params});
                    sendJson(response, result?.status ?? 200, result?.body ?? result ?? null);
                } else if (url.pathname === 'api' || url.pathname.startsWith('/api/')){
                    sendError(response, 404, 'NOT_FOUND', 'API route not found');
                } else if (request.method === 'GET' || request.method === 'HEAD'){
                    await servePublicFile(response, url.pathname, publicDirectory, request.method);
                } else {
                    sendError(response, 404, 'NOT_FOUND', 'The requested resource was not found');
                }
            } catch (error) {
                if ( response.headersSent ) {
                    response.destroy();
                    return;
                }
                if (error instanceof DomainError){
                    sendError(response, 400, error.code, error.message);
                } 
                sendError(response, 500, 'INTERNAL_SERVER_ERROR', 'An internal server error occurred');
            }
        })
    }