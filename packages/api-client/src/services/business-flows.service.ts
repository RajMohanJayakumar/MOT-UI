import enhancedBusinessService, {
  Business,
  Branch,
  BusinessListParams,
  Community,
  CreateBranchRequest,
  CreateBusinessRequest,
  JoinRequest,
  OperationConfig,
  UpdateOperationConfigRequest,
  communityService,
  joinRequestService,
} from './business.service';

export interface FullBusinessOnboardingInput {
  business: CreateBusinessRequest;
  mainBranch: Omit<CreateBranchRequest, 'business_id'>;
  /** Optional business-level operation configuration */
  businessOperationConfig?: UpdateOperationConfigRequest;
  /** Optional branch-level operation configuration for the main branch */
  branchOperationConfig?: UpdateOperationConfigRequest;
  /** Optional community join step for the main branch */
  communityJoin?: {
    communityId: number;
    message?: string;
  };
}

export interface FullBusinessOnboardingResult {
  business: Business;
  mainBranch: Branch;
  businessOperationConfig?: OperationConfig;
  branchOperationConfig?: OperationConfig;
  joinRequest?: JoinRequest;
}

export interface BranchWithConfigResult {
  branch: Branch;
  operationConfig?: OperationConfig;
}

export interface OwnerDashboardBootstrapResult {
  myBusinesses: Business[];
  branchesByBusiness: Record<number, Branch[]>;
}

export interface CustomerDiscoveryItem {
  business: Business;
  branches: Branch[];
  hours: any[];
  stats: any;
}

export interface CustomerDiscoveryResult {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  items: CustomerDiscoveryItem[];
}

export interface CommunityDiscoveryItem {
  community: Community;
  branches: Branch[];
}

export interface CommunityDiscoveryResult {
  data: CommunityDiscoveryItem[];
  total: number;
}

/**
 * High-level business/branch/operation/community flows.
 *
 * These helpers compose the low-level services into reusable flows that
 * closely match real-world onboarding and discovery scenarios. They are
 * intended to be used by tests, scripts, or higher-level hooks – they do
 * not contain any UI logic.
 */
export const businessFlows = {
  /**
   * Full owner onboarding flow in one place:
   *  - create business
   *  - create main branch
   *  - optionally configure business & branch operation settings
   *  - optionally create a join request to a community
   */
  async fullBusinessOnboarding(
    input: FullBusinessOnboardingInput,
  ): Promise<FullBusinessOnboardingResult> {
    const { business: businessInput, mainBranch, businessOperationConfig, branchOperationConfig, communityJoin } =
      input;

    const business = await enhancedBusinessService.createBusiness(businessInput);

    const mainBranchCreated = await enhancedBusinessService.createBranch({
      ...mainBranch,
      business_id: business.id,
    });

    let businessOpConfig: OperationConfig | undefined;
    if (businessOperationConfig) {
      businessOpConfig = await enhancedBusinessService.updateOperationConfig(
        business.id,
        businessOperationConfig,
      );
    }

    let branchOpConfig: OperationConfig | undefined;
    if (branchOperationConfig) {
      branchOpConfig = await enhancedBusinessService.updateOperationConfig(
        business.id,
        branchOperationConfig,
        mainBranchCreated.id,
      );
    }

    let joinRequest: JoinRequest | undefined;
    if (communityJoin) {
      joinRequest = await joinRequestService.create(communityJoin.communityId, {
        branch_id: mainBranchCreated.id,
        business_id: business.id,
        message: communityJoin.message,
      });
    }

    return {
      business,
      mainBranch: mainBranchCreated,
      businessOperationConfig: businessOpConfig,
      branchOperationConfig: branchOpConfig,
      joinRequest,
    };
  },

  /**
   * Add a new branch to an existing business, with optional operation
   * configuration applied at the branch level.
   */
  async addBranchWithConfig(
    businessId: number,
    branchInput: Omit<CreateBranchRequest, 'business_id'>,
    config?: UpdateOperationConfigRequest,
  ): Promise<BranchWithConfigResult> {
    const branch = await enhancedBusinessService.createBranch({
      ...branchInput,
      business_id: businessId,
    });

    let operationConfig: OperationConfig | undefined;
    if (config) {
      operationConfig = await enhancedBusinessService.updateOperationConfig(
        businessId,
        config,
        branch.id,
      );
    }

    return { branch, operationConfig };
  },

  /**
   * Bootstrap data for the business owner dashboard:
   *  - load all of the current user's businesses
   *  - load all branches for each business
   */
  async ownerDashboardBootstrap(): Promise<OwnerDashboardBootstrapResult> {
    const myBusinesses = await enhancedBusinessService.getMyBusinesses();
    const branchesByBusiness: Record<number, Branch[]> = {};

    for (const business of myBusinesses) {
      branchesByBusiness[business.id] = await enhancedBusinessService.getBranches(business.id);
    }

    return { myBusinesses, branchesByBusiness };
  },

  /**
   * Customer-facing discovery flow:
   *  - list businesses with filters
   *  - for each business, load branches, hours, and stats
   */
  async customerDiscovery(
    params?: BusinessListParams,
  ): Promise<CustomerDiscoveryResult> {
    const paginated = await enhancedBusinessService.getBusinesses(params);

    const items: CustomerDiscoveryItem[] = await Promise.all(
      paginated.data.map(async (business) => {
        const [branches, hours, stats] = await Promise.all([
          enhancedBusinessService.getBranches(business.id),
          enhancedBusinessService.getBusinessHours(business.id),
          enhancedBusinessService.getBusinessStats(business.id),
        ]);

        return { business, branches, hours, stats };
      }),
    );

    return {
      page: paginated.page,
      page_size: paginated.page_size,
      total: paginated.total,
      total_pages: paginated.total_pages,
      items,
    };
  },

  /**
   * Toggle favorite for a business and return a fully enriched view that
   * includes branches and stats.
   */
  async toggleFavoriteAndGetDetails(businessId: number) {
    const [business, favorite, stats] = await Promise.all([
      enhancedBusinessService.getBusinessById(businessId),
      enhancedBusinessService.toggleFavorite(businessId),
      enhancedBusinessService.getBusinessStats(businessId),
    ]);

    const branches = await enhancedBusinessService.getBranches(businessId);

    return {
      business,
      branches,
      stats,
      isFavorite: favorite.is_favorite,
    };
  },

  /**
   * Community discovery flow:
   *  - list communities
   *  - for each community, load its branches
   */
  async communityDiscovery(
    params?: { page?: number; page_size?: number; status?: string },
  ): Promise<CommunityDiscoveryResult> {
    const { data, total } = await communityService.list(params);

    const items: CommunityDiscoveryItem[] = await Promise.all(
      data.map(async (community) => {
        const branches = await communityService.getBranches(community.id);
        return { community, branches };
      }),
    );

    return { data: items, total };
  },
};

export default businessFlows;
