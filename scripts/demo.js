import{
    createEvent,
    addTiers,
    nextInWaitlist,
    seatsLeft,
    bookTicket,
    findBookingByReference,
    cancelBooking,
    createStore,
    joinWaitlist,
} from '../src/domain/inventory.js';
import { DomainError } from '../src/domain/errors.js';

const store = createStore();

const event = createEvent(store, {
    title: 'Remote out of the box',
    city: 'San Francisco',
    venue: 'Tech Hub',
    organizerId: 'org-123',
    startsAT: '2026-10-26T10:00:00Z',
});

const tier = addTiers(store, event.id, {
    name: 'Regular',
    priceCents: 50000,
    capacity: 10,
});
console.log(`Created event: ${event.title} with tier: ${tier.name} and capacity: ${tier.capacity}. \n`);

function attempt(description, action){
    console.log(`Attempting: ${description}`);
    try {
        const result = action();
        console.log(`Success: ${description}`);
        return result;
    } catch (error) {
        if(!(error instanceof DomainError)) throw error;
        console.log(`Failed: ${description} - ${error.code}: ${error.message}`);
    }
}

const AliceBooking = attempt('Alice books 3 tickets', () => bookTicket(store, tier.id, 'alice', 3));

attempt('Bob books 10 tickets', () => bookTicket(store, tier.id, 'bob', 10));

attempt(' Charlie books 5 tickets', () => bookTicket(store, tier.id, 'charlie', 5));

attempt(' Ade books 2 tickets', () => bookTicket(store, tier.id, 'ade', 2));

attempt('Blessing joins waitlist for 7 tickets', () => joinWaitlist(store, tier.id, 'blessing', 7));

console.log(`\n Looking Alice's booking by reference: ${AliceBooking.reference}`);
console.log (findBookingByReference(store, AliceBooking.reference));


console.log();
attempt('Ade cancels booking', () => cancelBooking(store, AliceBooking.reference));

console.log(`Seats left in ${tier.name}: ${seatsLeft(tier)}`);

const next = nextInWaitlist(store, tier.id);
console.log(`Next in waitlist: ${next ? next.userId : 'No one in waitlist or not enough tickets available'}`);