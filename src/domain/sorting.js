

const defaultCompare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

//the main sorting fucntion happens here, it  takes items from sortEvents and sorts by diving the array into halves and merging them back together in sorted order 
export function mergeSort(value, compare = defaultCompare){
    if ( value.length <= 1) return value;
    const mid = Math.floor(value.length / 2);
    const left = mergeSort(value.slice(0, mid), compare);
    const right = mergeSort(value.slice(mid), compare);
    return merge(left, right, compare);
}

function merge(left, right, compare){
    const merge = [];
    let i = 0;
    let j = 0;
    while (i < left.length && j < right.length) {
        // '<=' When both elements are equal, the algorithm takes the element from the left array first. That preserves their original relative order.
        if (compare(left[i], right[j]) <= 0) {
            merge.push(left[i]);
            i++;
        } else {
            merge.push(right[j]);
            j++;
        }
    }
    //this handle the case where one of the arrays has remaining elements after the main loop, and appends them to the merged array.
    while (i < left.length) merge.push(left[i++]);
    while (j < right.length) merge.push(right[j++]);
    return merge;
}