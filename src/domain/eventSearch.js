import {DomainError} from "./errors.js";
import {mergeSort} from "./sorting.js";

export function summarizeEvent(event, tiers){
    return{
        id: event.id,
        title: event.title,
        city: event.city,
        venue: event.venue,
        startsAT: event.startsAT,
        tierCount: tiers.length,
        status: event.status,
        miniPriceCents: tiers.length ? Math.min(...tiers.map((t)=> t.priceCents)) : null,
        seatsLeft: tiers.reduce((total, t) => total + (t.capacity - t.sold), 0),
    };
}

function parseDate(value, field, {endOfDay = false} = {}){
    const time = new Date(value).getTime();
    if (Number.isNaN(time)) throw new DomainError('VALIDATION', `Invalid date for ${field}`);
    const isOnlyDate = /^\d{4}-\d{2}-\d{2}$/.test(String(value));
    return isOnlyDate && endOfDay ? time + 24 * 60 * 60 * 1000 - 1 : time;
}

export function filterEvent(summaries, {q, city, from, to, maxPriceCents, onlyAvailable} = {}){
    const text = q?.trim().toLowerCase();
    const wantedCity = city?.trim().toLowerCase();
    const fromTime = from ? parseDate(from, 'from'): undefined;
    const toTime = to ? parseDate(to, 'to', {endOfDay:true}): undefined;

    if (maxPriceCents !== undefined && (!Number.isInteger(maxPriceCents) || maxPriceCents < 0)){
        throw new DomainError('VALIDATION', `${maxPriceCents} must be a whole number of cents`);
    }

   return summaries.filter((event) => {
        if (text && !`${event.title} ${event.venue}`.toLowerCase().includes(text)) return false;
        if (wantedCity && event.city.toLowerCase() !== wantedCity) return false;
        const startsAt = new Date(event.startsAT).getTime();
        if ( fromTime !== undefined && startsAt < fromTime) return false;
        if (toTime !== undefined && startsAt > toTime) return false;
        if (maxPriceCents !== undefined && (event.miniPriceCents!== null && event.miniPriceCents > maxPriceCents)) return false;
        if (onlyAvailable && event.seatsLeft <= 0) return false;
        return true;
    });
}

    const compareText = (a,b)=> (a < b ? -1 : a > b ? 1 : 0);

    //this help to break ties when items are equal in the main sorting criteria, it uses id of the events to ensure a consistent order.
    const byTitleId = (a,b) => (
        compareText(a.title.toLowerCase(), b.title.toLowerCase()) || compareText(a.id, b.id)
    )

    //Defining sorters for different criteria: date, price, and availability
    const SORTERS = {
        date: (a,b) => compareText(a.startsAT, b.startsAT) || byTitleId(a,b),

        price: (a,b) => {
             // Events with no tiers have no price: put them last, that why we use Infinity for their price
            const priceA = a.miniPriceCents ?? Infinity;
            const priceB = b.miniPriceCents ?? Infinity;
            return (priceA === priceB ? 0 : priceA < priceB ? -1 : 1) || byTitleId(a,b);
        },

        availability: (a,b) => b.seatsLeft - a.seatsLeft || byTitleId(a,b),
    };

    const SORT_OPTIONS = Object.keys(SORTERS);
    export function sortEvents(summaries, sortBy = 'date'){
        if (!Object.hasOwn(SORTERS, sortBy)) { throw new DomainError('VALIDATION', `Invalid sort option ${sortBy}. Must be one of ${SORT_OPTIONS.join(', ')}`);
    }
    return mergeSort(summaries, SORTERS[sortBy]);
    }

    export function searchEvents(summaries, criteria = {}, sortBy = 'date'){
        return sortEvents(filterEvent(summaries, criteria), sortBy);
    }