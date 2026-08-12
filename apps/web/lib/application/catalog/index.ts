import type {
  DatabasePort,
  ProductRecord,
  FeatureRecord,
  PlanWithFeaturesRecord,
} from '@quant/database';
import {
  AppError,
  ErrorCodes,
  generateId,
  type CreateProductRequest,
  type UpdateProductRequest,
  type CreateFeatureRequest,
  type UpdateFeatureRequest,
  type CreatePlanRequest,
  type UpdatePlanRequest,
} from '@quant/shared';

export async function listProducts(db: DatabasePort): Promise<ProductRecord[]> {
  return db.products.findAll();
}

export async function createProduct(
  db: DatabasePort,
  input: CreateProductRequest
): Promise<ProductRecord> {
  const existing = await db.products.findByCode(input.code);
  if (existing) {
    throw new AppError(ErrorCodes.CONFLICT, `Product with code '${input.code}' already exists`);
  }
  return db.products.create({
    id: generateId('PRD'),
    code: input.code,
    name: input.name,
    status: 'ACTIVE',
  });
}

export async function updateProduct(
  db: DatabasePort,
  id: string,
  input: UpdateProductRequest
): Promise<ProductRecord> {
  const product = await db.products.findById(id);
  if (!product) {
    throw new AppError(ErrorCodes.PRODUCT_NOT_FOUND, `Product not found with id '${id}'`);
  }
  return db.products.update(id, input);
}

export async function listFeatures(db: DatabasePort): Promise<FeatureRecord[]> {
  return db.features.findAll();
}

export async function createFeature(
  db: DatabasePort,
  input: CreateFeatureRequest
): Promise<FeatureRecord> {
  const existing = await db.features.findByCode(input.code);
  if (existing) {
    throw new AppError(ErrorCodes.CONFLICT, `Feature with code '${input.code}' already exists`);
  }
  return db.features.create({
    id: generateId('FTR'),
    code: input.code,
    name: input.name,
    status: 'ACTIVE',
  });
}

export async function updateFeature(
  db: DatabasePort,
  id: string,
  input: UpdateFeatureRequest
): Promise<FeatureRecord> {
  const feature = await db.features.findById(id);
  if (!feature) {
    throw new AppError(ErrorCodes.FEATURE_NOT_FOUND, `Feature not found with id '${id}'`);
  }
  return db.features.update(id, input);
}

export async function listPlans(db: DatabasePort): Promise<PlanWithFeaturesRecord[]> {
  return db.plans.findAll();
}

export async function createPlan(
  db: DatabasePort,
  input: CreatePlanRequest
): Promise<PlanWithFeaturesRecord> {
  const existing = await db.plans.findByCode(input.code);
  if (existing) {
    throw new AppError(ErrorCodes.CONFLICT, `Plan with code '${input.code}' already exists`);
  }

  // Resolve feature codes to IDs
  const allFeatures = await db.features.findAll();
  const featureIdMap = new Map(allFeatures.map((f) => [f.code, f.id]));
  const featureIds: string[] = [];

  for (const code of input.feature_codes) {
    const id = featureIdMap.get(code);
    if (!id) {
      throw new AppError(ErrorCodes.FEATURE_NOT_FOUND, `Feature with code '${code}' does not exist`);
    }
    featureIds.push(id);
  }

  return db.plans.create(
    {
      id: generateId('PLN'),
      code: input.code,
      name: input.name,
      status: 'ACTIVE',
    },
    featureIds
  );
}

export async function updatePlan(
  db: DatabasePort,
  id: string,
  input: UpdatePlanRequest
): Promise<PlanWithFeaturesRecord> {
  const plan = await db.plans.findById(id);
  if (!plan) {
    throw new AppError(ErrorCodes.PLAN_NOT_FOUND, `Plan not found with id '${id}'`);
  }

  let featureIds: string[] | undefined;
  if (input.feature_codes !== undefined) {
    const allFeatures = await db.features.findAll();
    const featureIdMap = new Map(allFeatures.map((f) => [f.code, f.id]));
    featureIds = [];
    for (const code of input.feature_codes) {
      const fId = featureIdMap.get(code);
      if (!fId) {
        throw new AppError(ErrorCodes.FEATURE_NOT_FOUND, `Feature with code '${code}' does not exist`);
      }
      featureIds.push(fId);
    }
  }

  return db.plans.update(
    id,
    {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    featureIds
  );
}
