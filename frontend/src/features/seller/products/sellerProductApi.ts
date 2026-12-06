import { sprintBApi } from "../../../services/api/sprintBApi";
import type { ProductCreateRequest, ProductResponseDTO, ConsignmentRequestPayload } from "../../../services/api/sprintBApi";

export const sellerProductApi = {
  async create(data: ProductCreateRequest): Promise<ProductResponseDTO> {
    return await sprintBApi.createProduct(data);
  },

  async requestConsignment(
    productId: string,
    req: ConsignmentRequestPayload
  ) {
    return await sprintBApi.createConsignmentRequest(productId, req);
  },
};
