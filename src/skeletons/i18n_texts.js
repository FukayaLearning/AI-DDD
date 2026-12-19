export function toSafeLocaleIdent(locale) {
  return String(locale).replace(/[^a-zA-Z0-9]/g, "_");
}

export function getSkeletonCatalogTexts(locale) {
  const norm = String(locale || "en");
  const lower = norm.toLowerCase();
  if (lower === "en") {
    return {
      locale: norm,
      healthyTitle: "Service Healthy",
      unavailableTitle: "Service Unavailable",
      notFoundTitle: "Not Found",
      notFoundBody: "Page Not Found",
      clockUnavailable: "System clock is unavailable",
    };
  }
  if (lower === "ja") {
    return {
      locale: norm,
      healthyTitle: "サービス正常",
      unavailableTitle: "サービス利用不可",
      notFoundTitle: "見つかりません",
      notFoundBody: "ページが見つかりません",
      clockUnavailable: "システム時刻を取得できません",
    };
  }
  return {
    locale: norm,
    healthyTitle: `[${norm}] Service Healthy`,
    unavailableTitle: `[${norm}] Service Unavailable`,
    notFoundTitle: `[${norm}] Not Found`,
    notFoundBody: `[${norm}] Page Not Found`,
    clockUnavailable: `[${norm}] System clock is unavailable`,
  };
}
