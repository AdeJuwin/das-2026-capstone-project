/* this file contains the domain errors that can be thrown in the application 
   the DomainError class extends the built-in Error class and adds a code and details property to provide more context about the error.
   the name property is set to "DomainError" to differentiate it from other error types.
*/

export class DomainError extends Error {
  constructor(message, code, details) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
  }
}