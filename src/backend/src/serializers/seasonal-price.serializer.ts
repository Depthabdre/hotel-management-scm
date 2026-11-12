import { SeasonalPrice } from '@prisma/client';

export function serializeSeasonalPrice(seasonalPrice: SeasonalPrice) {
  return {
    ...seasonalPrice,
    startDate: seasonalPrice.startDate.toISOString().slice(0, 10),
    endDate: seasonalPrice.endDate.toISOString().slice(0, 10),
  };
}
