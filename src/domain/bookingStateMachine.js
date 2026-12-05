export const BOOKING_STATES = Object.freeze([
    'pending',
    'paid',
    'cancelled',
    'refunded',
    'checked_in',
]);

//the freeze make sure the property of the objects cannot be modified
export const BOOKING_TRANSITIONS = Object.freeze({
    pending: Object.freeze(['paid', 'cancelled']),
    paid: Object.freeze(['refunded', 'checked_in']),
    cancelled: Object.freeze([]),
    refunded: Object.freeze([]),
    checked_in: Object.freeze([])
})

//this is used to determine if a booking to change its state to another state, it checks if the transition is valid based on the current state of the booking and the desired state.
export function canTransitionBooking(fromState, toState){
    return Object.hasOwn(BOOKING_TRANSITIONS, fromState) && BOOKING_TRANSITIONS[fromState].includes(toState);
};

//makes sure that the transition is valid, if not it throws an error with a message indicating that the transition is not allowed.
export function assertBookingTransition(fromState, toState){
    if(!canTransitionBooking(fromState, toState)){
        throw new DomainError('INVALID_STATE', `Cannot transition booking from ${fromState} to ${toState}`);
    }
};