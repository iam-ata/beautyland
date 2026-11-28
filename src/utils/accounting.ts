import {
  AdminOrder,
  Category,
  LedgerEntry,
  PaymentGatewayConfig,
  Product,
} from '@/types';

export const getProductCogs = (product: Product): number => {
  if (typeof product.cogs === 'number' && product.cogs >= 0) {
    return product.cogs;
  }
  return Math.round(product.salePrice * 0.62);
};

export interface GatewaySummary {
  gateway: string;
  label: string;
  orderCount: number;
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  pendingSettlement: number;
}

export interface CategoryRevenueBreakdown {
  categorySlug: string;
  categoryTitle: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
}

export interface FinancialSummary {
  activeOrderCount: number;
  cancelledOrderCount: number;
  grossMerchandiseSales: number;
  totalDiscounts: number;
  shippingCollected: number;
  vatCollected: number;
  totalRecognizedSales: number;
  settledSales: number;
  pendingSettlementSales: number;
  totalCogs: number;
  totalGatewayFees: number;
  grossProfitOnSales: number;
  manualIncome: number;
  manualExpenses: number;
  netOperatingProfit: number;
  netMarginPct: number;
  byGateway: GatewaySummary[];
  byCategory: CategoryRevenueBreakdown[];
}

const DEFAULT_GATEWAY_LABELS: Record<string, string> = {
  sep: 'درگاه سامان (SEP)',
  behpardakht: 'به پرداخت ملت',
  snapppay: 'اسنپ پی (اقساط ۴ ماهه)',
  zarinpal: 'زرین‌پال',
  card_to_card: 'کارت به کارت',
  cod: 'پرداخت در محل',
};

export const computeFinancialSummary = (
  orders: AdminOrder[],
  ledgerEntries: LedgerEntry[],
  products: Product[],
  categories: Category[],
  gatewayConfigs?: PaymentGatewayConfig[]
): FinancialSummary => {
  const activeOrders = orders.filter(
    (o) => o.status !== 'cancelled' && o.status !== 'returned'
  );
  const cancelledOrderCount = orders.length - activeOrders.length;

  let grossMerchandiseSales = 0;
  let totalDiscounts = 0;
  let shippingCollected = 0;
  let vatCollected = 0;
  let totalRecognizedSales = 0;
  let settledSales = 0;
  let totalCogs = 0;
  let totalGatewayFees = 0;

  const gatewayMap = new Map<string, GatewaySummary>();
  const seedCodes = gatewayConfigs?.length
    ? gatewayConfigs.map((g) => ({ code: g.code, title: g.title }))
    : [
        { code: 'sep', title: DEFAULT_GATEWAY_LABELS.sep },
        { code: 'behpardakht', title: DEFAULT_GATEWAY_LABELS.behpardakht },
        { code: 'snapppay', title: DEFAULT_GATEWAY_LABELS.snapppay },
      ];

  seedCodes.forEach((gw) => {
    gatewayMap.set(gw.code, {
      gateway: gw.code,
      label: gw.title,
      orderCount: 0,
      grossAmount: 0,
      feeAmount: 0,
      netAmount: 0,
      pendingSettlement: 0,
    });
  });

  const productById = new Map(products.map((p) => [p.id, p]));
  const categoryTitleBySlug = new Map(categories.map((c) => [c.slug, c.title]));
  const catStats = new Map<string, CategoryRevenueBreakdown>();

  for (const order of activeOrders) {
    grossMerchandiseSales += order.subtotal;
    totalDiscounts += order.discount;
    shippingCollected += order.shippingCost;
    vatCollected += order.vatAmount;
    totalRecognizedSales += order.total;
    totalGatewayFees += order.gatewayFee;

    if (order.settlementStatus === 'settled') {
      settledSales += order.total;
    }

    let gwEntry = gatewayMap.get(order.gateway);
    if (!gwEntry) {
      gwEntry = {
        gateway: order.gateway,
        label: order.gatewayTitle || DEFAULT_GATEWAY_LABELS[order.gateway] || order.gateway,
        orderCount: 0,
        grossAmount: 0,
        feeAmount: 0,
        netAmount: 0,
        pendingSettlement: 0,
      };
      gatewayMap.set(order.gateway, gwEntry);
    }
    gwEntry.orderCount += 1;
    gwEntry.grossAmount += order.total;
    gwEntry.feeAmount += order.gatewayFee;
    gwEntry.netAmount += Math.max(0, order.total - order.gatewayFee);
    if (order.settlementStatus === 'pending') {
      gwEntry.pendingSettlement += order.total;
    }

    for (const item of order.items) {
      const lineRev = item.qty * item.unitPrice;
      const lineCogs = item.qty * item.unitCogs;
      totalCogs += lineCogs;

      const prod = productById.get(item.productId);
      const slug = prod?.categorySlug || 'other';
      const title = categoryTitleBySlug.get(slug) || 'سایر محصولات';

      const prev = catStats.get(slug) || {
        categorySlug: slug,
        categoryTitle: title,
        unitsSold: 0,
        revenue: 0,
        cogs: 0,
        grossProfit: 0,
      };
      prev.unitsSold += item.qty;
      prev.revenue += lineRev;
      prev.cogs += lineCogs;
      prev.grossProfit = prev.revenue - prev.cogs;
      catStats.set(slug, prev);
    }
  }

  let manualIncome = 0;
  let manualExpenses = 0;
  for (const entry of ledgerEntries) {
    if (entry.type === 'income') manualIncome += entry.amount;
    else manualExpenses += entry.amount;
  }

  const pendingSettlementSales = Math.max(0, totalRecognizedSales - settledSales);
  const grossProfitOnSales = Math.max(0, totalRecognizedSales - vatCollected - totalCogs);
  const netOperatingProfit =
    totalRecognizedSales +
    manualIncome -
    totalCogs -
    totalGatewayFees -
    vatCollected -
    manualExpenses;

  const netMarginPct =
    totalRecognizedSales > 0
      ? Number(((netOperatingProfit / totalRecognizedSales) * 100).toFixed(1))
      : 0;

  return {
    activeOrderCount: activeOrders.length,
    cancelledOrderCount,
    grossMerchandiseSales,
    totalDiscounts,
    shippingCollected,
    vatCollected,
    totalRecognizedSales,
    settledSales,
    pendingSettlementSales,
    totalCogs,
    totalGatewayFees,
    grossProfitOnSales,
    manualIncome,
    manualExpenses,
    netOperatingProfit,
    netMarginPct,
    byGateway: Array.from(gatewayMap.values()),
    byCategory: Array.from(catStats.values()).sort((a, b) => b.revenue - a.revenue),
  };
};
