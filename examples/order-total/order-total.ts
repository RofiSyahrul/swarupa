import { bindInput, bindText, computed, define, signal } from 'swarupa';

const GIFT_PRICE = 3;

define('order-total', ({ get }) => {
  const ticketsInput = get('input.tickets');
  const giftInput = get('input.gift');
  const price = Number(get('data').value);

  const tickets = signal(ticketsInput.valueAsNumber);
  const isGift = signal(giftInput.checked);
  bindInput(ticketsInput, 'valueAsNumber', tickets);
  bindInput(giftInput, 'checked', isGift);

  const total = computed(() => {
    // An empty number input gives NaN.
    const ticketPrice = (tickets.value || 0) * price;
    return ticketPrice + (isGift.value ? GIFT_PRICE : 0);
  });
  bindText(get('output'), () => total.value);
});
