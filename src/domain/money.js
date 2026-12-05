export function InputMoney(amount) {
    if(!Number.isInteger(amount) || amount < 0) {
        throw new Error('amount must be a non-negative integer');
    }
    return (
        'NGN ' + (amount / 100).toFixed(2)
    );
}