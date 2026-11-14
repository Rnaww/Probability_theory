export const suits = ['♠', '♥', '♣', '♦'];
export const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const cardLabel = (id: number) => `${suits[Math.floor(id / 13)]}${ranks[id % 13]}`;
