import {Queue} from  './waitlistQueue.js';
import { newId, referenceId } from './ids.js';
import { DomainError } from './errors.js';
import { summarizeEvent } from './eventSearch.js';


export function createStore(){
    return {
    events: new Map(),
    tiers: new Map(),
    bookings: new Map(),
    bookingsByReference: new Map(),
    waitlist: new Map(),
    }
}

const MAX_TICKETS_PER_BOOKING = 10;

// Bookings in these states are holding seats. A cancelled one is not.
const HOLDS_SEATS = new Set(['pending', 'paid']);

//handling input errors
function textChecking(value, field){
    if(typeof value !== 'string' || value.trim() === ''){
        throw new DomainError('VALIDATION', `${field} is required`);
    };
    return value.trim();
}

function numberChecking(value, field, min){
if(!Number.isInteger(value) || value < min){
    throw new DomainError('VALIDATION', `${field} must be a whole number of at least ${min}`);
}
return value;
}

//searching by ticket tier
function getTier(store,  tierId){
    const tier = store.tiers.get(tierId);
    if(!tier){
        throw new DomainError('NOT_FOUND', `Ticket tier not found`);
    }
    return tier;
}

//create an event and save it in the store, the store being a map --> Organizer function 
export function createEvent(store, {title, city, venue = '', startsAT, organizerId}){
    const date = new Date(startsAT);
    if(Number.isNaN(date.getTime())){
        throw new DomainError('VALIDATION', `${startsAT} must be a valid date`)
    }

    const event = {
        id:newId(),
        title: textChecking(title, 'Title'),
        city: textChecking(city, 'City'),
        venue: String(venue).trim(),
        organizerId,
        startsAT: date.toISOString(),
        tierIds: [],
        status: 'draft', 
    }
    store.events.set(event.id, event);
    return event;
}

//Organizer setting up tier types with name, capacity and amount
export function addTiers(store, eventId, {name, priceCents, capacity}){
    const event = store.events.get(eventId)
    if(!event) throw new DomainError('NOT_FOUND', 'Event not found');

    const tier = {
        id: newId(),
        name: textChecking(name, 'Tier name'),
        priceCent: numberChecking(priceCents, 'priceCents', 0),
        capacity: numberChecking(capacity, 'capacity', 1),
        eventId,
        sold: 0
    }

    store.tiers.set(tier.id, tier);
    store.waitlist.set(tier.id, new Queue);
    console.log('waitlist', store.waitlist);
    event.tierIds.push(tier.id);
    return tier;
}

// with this an organizer can publish an event, but only if it has at least one ticket tier. from the store of events, i.e an event can be created and not yet published.
export function publishEvent(store, eventId){
    const event = store.events.get(eventId);
    if (event.tierIds.length === 0){
        throw new DomainError('INVALID_STATE', 'Cannot publish an event with no ticket tiers');
    }
    event.status = 'published';
    return event;
}

//what the public event list is built from, the summariseEvent function is used here
export function listEventSummaries(store, {publihsedOnly = true} = {}){
    return [...store.events.values()]
    .filter((event) => !publihsedOnly || event.status === 'published')
    .map((event) => summarizeEvent(event, event.tierIds.map((tierId) => store.tiers.get(tierId))));
}


//handling the seats remaining in each tiers
export function seatsLeft(tier){
    return tier.capacity - tier.sold;
}

export function bookTicket(store, tireId, userId, quantity){
    const tire = getTier(store, tireId);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_BOOKING)
        throw new DomainError('VALIDATION', `quantity is from 1 to ${MAX_TICKETS_PER_BOOKING}`)

    const left = seatsLeft(tire);
    if(left < quantity){
        const message = left === 0 ? `${tire.name} is sold out`: `Only ${left} ticket(s) left in ${tire.name}`
        throw new DomainError('SOLD_OUT', message, {seatsLeft: left});
    }

    tire.sold += quantity;

    let reference;
    do{
        reference = referenceId();
    } while(store.bookingsByReference.has(reference));

    const booking = {
        id: newId(),
        reference,
        tireId,
        userId,
        quantity,
        status: 'pending',
        createdAt: new Date().toISOString(),
    }
    store.bookingsByReference.set(reference, booking);
    return booking;
}

export function findBookingByReference(store, reference){
    const booking = store.bookingsByReference.get(reference);
    return booking;
}

export function cancelBooking(store, reference){
    const booking = findBookingByReference(store, reference);
    if(!booking){
        throw new DomainError('NOT_FOUND', `Booking not found`);
    }
    if(!HOLDS_SEATS.has(booking.status)){
        throw new DomainError('INVALID_STATE', `The Booking is already ${booking.status} and cannot be cancelled`);
    }
    getTier(store, booking.tierId).sold -= booking.quantity;
    booking.status = 'cancelled';
    return booking;
}

export function joinWaitlist(store, tierId, userId, quantity){
    const tier = getTier(store, tierId);
    if(!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_BOOKING){
        throw new DomainError('VALIDATION', `quantity is from 1 to ${MAX_TICKETS_PER_BOOKING}`);
    }
    if (seatsLeft(tier) >= quantity){
        throw new DomainError('NOT_SOLD_OUT', `There are enough seats available in ${tier.name} for your request`);
    }
    const queue = store.waitlist.get(tierId);
    queue.enqueue({userId, quantity});
    //console.log('waitlist', store.waitlist);
    return {position: queue.size}
}

//Handling the occasion of the next person in the waitlist not get enough tickets, so we need to check the next person in the queue
export function nextInWaitlist(store, tierId){
    const tier = getTier(store, tierId);
    const queue = store.waitlist.get(tierId);
    const head = queue.peek();
    if(!head || seatsLeft(tier) < head.quantity) return undefined;
    return queue.dequeue();
}