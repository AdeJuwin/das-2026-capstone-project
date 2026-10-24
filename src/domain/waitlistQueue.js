class Node {
  constructor(value) {
    this.value = value;
    this.next = null;
  }
}

export class Queue {
    #head = null;
    #tail = null;
    #size = 0;

    get size() {
        return this.#size;
    }

    // this method adds a new node with the given value to the end of the queue
    enqueue(value) {
        const newNode = new Node(value);
        if (this.#tail) {
            this.#tail.next = newNode;
        } else {
            this.#head = newNode;
        }
        this.#tail = newNode;
        this.#size++;
    }

    // this method removes and returns the value of the head node from the queue and make the next node the new head. If the queue is empty, it returns undefined.
    dequeue() {
        if (!this.#head) return undefined;
        const value = this.#head.value;
        this.#head = this.#head.next;
        if (!this.#head) {
            this.#tail = null;
        }
        this.#size--;
        return value;
    }

    // this method returns the value of the head node without removing it from the queue
    peek() {
        return this.#head?.value;
    }

    // this method returns an array of all the values in the queue, in the order they were added
    toArray() {
        const items = [];
        for (let node = this.#head; node; node = node.next) {
            items.push(node.value);
            return items;
        }
    }
}