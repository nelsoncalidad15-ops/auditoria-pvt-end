import { ASESOR_CHECKLIST_ITEMS, AUDIT_QUESTIONS, OR_CHECKLIST_ITEMS, PRE_DELIVERY_CHECKLIST_ITEMS, STAFF_BY_LOCATION, SUBGERENTE_CHECKLIST_ITEMS } from "../constants";
import { createClientId } from "../lib/utils";
import { AuditCategory, AuditStructureScope, AuditTemplateItem, ScoreLink } from "../types";

function getStorageKey(scope: AuditStructureScope) {
  return `audit-structure-v1:${scope}`;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || createClientId();
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const DEFAULT_SCORE_AREA_RULES = [
  { category: "Técnicos", questionIncludes: "firma en cada campo de diagnostico y reparacion realizada", scoreLinks: [{ area: "Jefe de Taller", weight: 100 }] },
  { category: "Técnicos", questionIncludes: "informa al jefe de taller", scoreLinks: [{ area: "Jefe de Taller", weight: 100 }] },
  { category: "Técnicos", questionIncludes: "se llevan a cabo todas las tareas descriptas en el check list de mantenimiento", scoreLinks: [{ area: "Jefe de Taller", weight: 100 }] },
  { category: "Técnicos", questionIncludes: "bidones de aceite con tapa", scoreLinks: [{ area: "Jefe de Taller", weight: 100 }] },
  { category: "Técnicos", questionIncludes: "productos toxicos y o inflamables rotulados", scoreLinks: [{ area: "Jefe de Taller", weight: 100 }] },
  { category: "Pre Entrega", questionIncludes: "bidones de aceite con tapa", scoreLinks: [{ area: "Jefe de Taller", weight: 100 }] },
] as const;

function getDefaultScoreLinks(categoryName: string, question: string): ScoreLink[] {
  const normalizedCategory = normalizeText(categoryName);
  const normalizedQuestion = normalizeText(question);

  return DEFAULT_SCORE_AREA_RULES
    .filter((rule) => normalizeText(rule.category) === normalizedCategory && normalizedQuestion.includes(rule.questionIncludes))
    .flatMap((rule) => rule.scoreLinks)
    .map((link) => ({ area: link.area, weight: link.weight }));
}

function normalizeScoreLinks(categoryName: string, question: string, scoreLinks: unknown, scoreAreas: unknown) {
  if (Array.isArray(scoreLinks)) {
    return scoreLinks
      .map((link: any) => ({
        area: typeof link?.area === "string" ? link.area.trim() : "",
        weight: Number(link?.weight),
        destinationItemId: typeof link?.destinationItemId === "string" ? link.destinationItemId.trim() : "",
        destinationItemText: typeof link?.destinationItemText === "string" ? link.destinationItemText.trim() : "",
      }))
      .filter((link) => isNonEmptyString(link.area) && Number.isFinite(link.weight) && link.weight > 0)
      .map((link) => ({
        area: link.area,
        weight: Math.min(100, Math.max(1, Math.round(link.weight))),
        destinationItemId: link.destinationItemId,
        destinationItemText: link.destinationItemText,
      }));
  }

  if (Array.isArray(scoreAreas) && scoreAreas.length > 0) {
    const defaultWeight = Math.max(1, Math.round(100 / scoreAreas.length));
    return scoreAreas.filter(isNonEmptyString).map((area) => ({ area, weight: defaultWeight }));
  }

  return getDefaultScoreLinks(categoryName, question);
}

function buildScoreAreas(scoreLinks: ScoreLink[]) {
  return scoreLinks.map((link) => link.area);
}

function buildScoreLinks(categoryName: string, question: string, scoreLinks: unknown, scoreAreas: unknown) {
  const normalizedLinks = normalizeScoreLinks(categoryName, question, scoreLinks, scoreAreas);
  return normalizedLinks.length > 0 ? normalizedLinks : getDefaultScoreLinks(categoryName, question);
}

function buildTemplateItems(name: string, items: AuditTemplateItem[]): AuditTemplateItem[] {
  return items.map((item, index) => ({
    ...item,
    id: item.id || `${slugify(name)}-${index + 1}`,
    text: item.text,
    required: false,
    block: item.block || "General",
    priority: item.priority || "medium",
    guidance: item.guidance || "",
    requiresCommentOnFail: typeof item.requiresCommentOnFail === "boolean" ? item.requiresCommentOnFail : false,
    description: item.description || "",
    responsibleRoles: Array.isArray(item.responsibleRoles) ? item.responsibleRoles : [],
    sector: item.sector || "resumen",
    allowsNa: typeof item.allowsNa === "boolean" ? item.allowsNa : true,
    weight: typeof item.weight === "number" ? item.weight : 1,
    order: typeof item.order === "number" ? item.order : index + 1,
    active: typeof item.active === "boolean" ? item.active : true,
    calculationMode: item.calculationMode === "calculated" ? "calculated" : "manual",
    scoreLinks: (() => {
      const normalizedLinks = buildScoreLinks(name, item.text, item.scoreLinks, item.scoreAreas);
      return normalizedLinks;
    })(),
    scoreAreas: (() => {
      const normalizedLinks = buildScoreLinks(name, item.text, item.scoreLinks, item.scoreAreas);
      return buildScoreAreas(normalizedLinks);
    })(),
  }));
}

function getCategoryDefaultItems(name: string, questions: string[]): AuditTemplateItem[] {
  if (name === "Ordenes") {
    return buildTemplateItems(name, OR_CHECKLIST_ITEMS);
  }

  if (name === "Pre Entrega") {
    return buildTemplateItems(name, PRE_DELIVERY_CHECKLIST_ITEMS);
  }

  if (name === "Subgerente de servicio") {
    return buildTemplateItems(name, SUBGERENTE_CHECKLIST_ITEMS);
  }

  if (name === "Asesores de servicio") {
    return buildTemplateItems(name, ASESOR_CHECKLIST_ITEMS);
  }

  return questions.map((question, index) => ({
    id: `${slugify(name)}-${index + 1}`,
    text: question,
    required: false,
    block: "General",
    priority: "medium" as const,
    guidance: "",
    requiresCommentOnFail: false,
    description: "",
    responsibleRoles: [],
    sector: "resumen" as const,
    allowsNa: true,
    weight: 1,
    order: index + 1,
    active: true,
    calculationMode: "manual",
    scoreLinks: getDefaultScoreLinks(name, question),
    scoreAreas: getDefaultScoreLinks(name, question).map((link) => link.area),
  }));
}

function shouldUpgradePreDeliveryCategory(category: any) {
  if (category?.name !== "Pre Entrega" || !Array.isArray(category?.items)) {
    return false;
  }

  const itemTexts = category.items.map((item: any) => String(item?.text || ""));
  const hasLegacyOnlyItems = itemTexts.includes("Lavado 24hs antes de la entrega.") || itemTexts.includes("Fecha y registro de contactos con clientes de pre entrega.");
  const hasNewDocumentaryItem = itemTexts.some((text: string) => text.includes("3 planes") || text.includes("Vale a Taller") || text.includes("3 de tradicional"));

  return hasLegacyOnlyItems && !hasNewDocumentaryItem;
}

function shouldUpgradeOrdersCategory(category: any) {
  if (category?.name !== "Ordenes" || !Array.isArray(category?.items)) {
    return false;
  }

  // If it already has at least the 27 official items (including any user-added questions), keep it
  const itemTexts = category.items.map((item: any) => String(item?.text || ""));
  const hasOfficial27 = category.items.length >= 27
    && itemTexts.some((text: string) => text.includes("Concesionario Vendedor"))
    && itemTexts.some((text: string) => text.includes("Enumera los Trabajos"))
    && itemTexts.some((text: string) => text.includes("27. Lavador — Checklist"));

  return !hasOfficial27;
}

export function getDefaultAuditCategories(scope: AuditStructureScope = "Salta"): AuditCategory[] {
  const effectiveScope: "Salta" | "Jujuy" = scope === "Jujuy" ? "Jujuy" : "Salta";
  const staffByLocation = STAFF_BY_LOCATION[effectiveScope] || STAFF_BY_LOCATION.Salta;

  return Object.entries(AUDIT_QUESTIONS).map(([name, questions]) => ({
    id: slugify(name),
    name,
    description: "",
    staffOptions: staffByLocation[name as keyof typeof staffByLocation] ?? [],
    items: getCategoryDefaultItems(name, questions),
  }));
}

export interface NormalizeAuditCategoriesOptions {
  includeMissingDefaults?: boolean;
  scope?: AuditStructureScope;
}

export function normalizeAuditCategories(categories: AuditCategory[] | unknown, options: NormalizeAuditCategoriesOptions = {}): AuditCategory[] {
  const scope: "Salta" | "Jujuy" = options.scope === "Jujuy" ? "Jujuy" : "Salta";
  const defaultCategories = getDefaultAuditCategories(scope);
  const includeMissingDefaults = options.includeMissingDefaults !== false;

  if (!Array.isArray(categories) || categories.length === 0) {
    return includeMissingDefaults ? defaultCategories : [];
  }

  const usedCategoryIds = new Set<string>();
  const normalized = categories.flatMap((category: any, categoryIndex: number) => {
    const normalizedName = typeof category?.name === "string" ? category.name.trim() : "";
    if (!normalizedName) {
      return [];
    }

    const defaultCategory = defaultCategories.find((item) => item.name === category.name);
    const shouldUpgradeCategory = shouldUpgradePreDeliveryCategory(category) || shouldUpgradeOrdersCategory(category);
    const rawCategoryId = typeof category?.id === "string" ? category.id.trim() : "";
    let nextCategoryId = rawCategoryId || slugify(normalizedName);
    let duplicateIndex = 2;
    while (usedCategoryIds.has(nextCategoryId)) {
      nextCategoryId = `${slugify(normalizedName)}-${duplicateIndex}`;
      duplicateIndex += 1;
    }
    usedCategoryIds.add(nextCategoryId);

    const usedItemIds = new Set<string>();
    return [{
      id: nextCategoryId,
      name: normalizedName,
      description: typeof category.description === "string" ? category.description : "",
      staffOptions: Array.isArray(category.staffOptions) ? category.staffOptions : [],
      items: shouldUpgradeCategory && defaultCategory
        ? defaultCategory.items
        : Array.isArray(category.items)
        ? category.items.flatMap((item: any, index: number) => {
            const normalizedItemText = typeof item?.text === "string" ? item.text.trim() : "";
            if (!normalizedItemText) {
              return [];
            }

            const rawItemId = typeof item?.id === "string" ? item.id.trim() : "";
            let nextItemId = rawItemId || `${slugify(normalizedName)}-${index + 1}`;
            let itemDuplicateIndex = 2;
            while (usedItemIds.has(nextItemId)) {
              nextItemId = `${slugify(normalizedName)}-${categoryIndex + 1}-${index + 1}-${itemDuplicateIndex}`;
              itemDuplicateIndex += 1;
            }
            const itemRoles = Array.isArray(item.responsibleRoles) ? item.responsibleRoles : [];
            const sanitizedRoles = (normalizedName === "Ordenes" && (
              rawItemId === "or-26" || rawItemId === "or-12" ||
              normalizedItemText.includes("Validación de Ampliaciones") ||
              normalizedItemText.includes("Campo de Ampliaciones")
            )) ? itemRoles.filter((role: any) => role !== "repuestos") : itemRoles;

            return [{
            id: nextItemId,
            text: normalizedItemText,
            required: typeof item.required === "boolean" ? item.required : false,
            block: typeof item.block === "string" && item.block.trim() ? item.block.trim() : "General",
            priority: item.priority === "high" || item.priority === "medium" || item.priority === "low" ? item.priority : "medium",
            guidance: typeof item.guidance === "string" ? item.guidance : "",
            requiresCommentOnFail: typeof item.requiresCommentOnFail === "boolean" ? item.requiresCommentOnFail : false,
            description: typeof item.description === "string" ? item.description : "",
            responsibleRoles: sanitizedRoles,
            sector: typeof item.sector === "string" && item.sector.trim() ? item.sector : "resumen",
            allowsNa: typeof item.allowsNa === "boolean" ? item.allowsNa : true,
            weight: typeof item.weight === "number" ? item.weight : 1,
            order: typeof item.order === "number" ? item.order : index + 1,
            active: typeof item.active === "boolean" ? item.active : true,
    calculationMode: item.calculationMode === "calculated" ? "calculated" : "manual",
            scoreLinks: (() => {
              const normalizedLinks = buildScoreLinks(normalizedName, normalizedItemText, item.scoreLinks, item.scoreAreas);
              return normalizedLinks;
            })(),
            scoreAreas: (() => {
              const normalizedLinks = buildScoreLinks(normalizedName, normalizedItemText, item.scoreLinks, item.scoreAreas);
              return buildScoreAreas(normalizedLinks);
            })(),
          }];
        })
        : [],
    }];
  });

  // Include any missing default categories
  const missingDefaults = defaultCategories.filter(
    (defaultCat) => !normalized.some((cat) => cat.name === defaultCat.name)
  );

  // El directorio de controllers es configuración necesaria incluso al leer
  // hojas antiguas que todavía no contienen esta categoría.
  const controllerDirectory = missingDefaults.filter((category) => category.name === "Controllers de OR");
  const result = includeMissingDefaults ? [...normalized, ...missingDefaults] : [...normalized, ...controllerDirectory];

  // Sanitize contaminated cache / sheet data:
  // If Jujuy has Salta's exact advisors ("Mauro Gutierrez", "Cristian Cardozo", "Carlos Farina"),
  // clear them so Jujuy never accidentally shows Salta's advisors due to old cached fallbacks or legacy sheet data.
  if (scope === "Jujuy") {
    const saltaAdvisorSet = new Set(STAFF_BY_LOCATION.Salta["Asesores de servicio"]);
    return result.map((cat) => {
      if (cat.name === "Asesores de servicio" || cat.name === "Ordenes") {
        const isPolluted = cat.staffOptions.length > 0 && cat.staffOptions.every((name: string) => saltaAdvisorSet.has(name));
        if (isPolluted) {
          return { ...cat, staffOptions: [] };
        }
      }
      return cat;
    });
  }

  return result;
}

export function getStoredAuditCategories(scope: AuditStructureScope = "Jujuy"): AuditCategory[] {
  const effectiveScope: "Salta" | "Jujuy" = scope === "Salta" ? "Salta" : "Jujuy";
  try {
    const rawValue = localStorage.getItem(getStorageKey(effectiveScope));
    if (!rawValue) {
      return getDefaultAuditCategories(effectiveScope);
    }

    return normalizeAuditCategories(JSON.parse(rawValue) as AuditCategory[], { scope: effectiveScope });
  } catch {
    return getDefaultAuditCategories(effectiveScope);
  }
}

export function saveAuditCategories(categories: AuditCategory[], scope: AuditStructureScope = "Jujuy") {
  const effectiveScope: "Salta" | "Jujuy" = scope === "Salta" ? "Salta" : "Jujuy";
  localStorage.setItem(getStorageKey(effectiveScope), JSON.stringify(categories));
}

export function resetAuditCategories(scope: AuditStructureScope = "Jujuy") {
  const effectiveScope: "Salta" | "Jujuy" = scope === "Salta" ? "Salta" : "Jujuy";
  const defaults = getDefaultAuditCategories(effectiveScope);
  saveAuditCategories(defaults, effectiveScope);
  return defaults;
}

