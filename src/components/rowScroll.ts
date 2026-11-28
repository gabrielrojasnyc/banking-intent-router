interface RowGeometry {
  /** How far the row is already scrolled. */
  scrollLeft: number;
  /** Left edge of the row on screen. */
  rowLeft: number;
  rowWidth: number;
  /** Left edge of the card on screen. */
  cardLeft: number;
  cardWidth: number;
}

/** The horizontal scroll position that puts a card in the middle of its row. */
export function rowScrollLeftToCentre({ scrollLeft, rowLeft, rowWidth, cardLeft, cardWidth }: RowGeometry): number {
  const cardOffsetInRow = scrollLeft + (cardLeft - rowLeft);
  return Math.max(0, cardOffsetInRow - (rowWidth - cardWidth) / 2);
}

/**
 * Brings a card to the middle of its own row. The page itself never moves,
 * so the search bar and the answer stay where the person is looking.
 */
export function centreCardInRow(card: HTMLElement): void {
  const row = card.parentElement;
  if (!row) return;

  const rowBox = row.getBoundingClientRect();
  const cardBox = card.getBoundingClientRect();

  row.scrollTo({
    left: rowScrollLeftToCentre({
      scrollLeft: row.scrollLeft,
      rowLeft: rowBox.left,
      rowWidth: rowBox.width,
      cardLeft: cardBox.left,
      cardWidth: cardBox.width,
    }),
    behavior: "smooth",
  });
}
