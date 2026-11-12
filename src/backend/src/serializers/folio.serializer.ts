import { Folio, FolioItem, Prisma } from '@prisma/client';

type FolioWithItems = Folio & {
  items: FolioItem[];
};

export function serializeFolio(folio: FolioWithItems) {
  const { items, ...rest } = folio;
  const total = items.reduce((sum, item) => sum.add(item.amount), new Prisma.Decimal(0));

  return {
    ...rest,
    total: total.toNumber(),
    items: items.map((item) => ({
      id: item.id,
      category: item.category,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      amount: item.amount,
      createdAt: item.createdAt,
    })),
  };
}
