/**
 * Apifox API Client
 * Based on Apifox Open API (https://apifox-openapi.apifox.cn/)
 */

import axios, { AxiosInstance, AxiosError } from 'axios';

// API Base URL
const API_BASE_URL = 'https://api.apifox.com';

// Type definitions
export interface ApifoxConfig {
  accessToken: string;
  projectId: string;
}

export interface ApiFolder {
  id?: number;
  name: string;
  parentId?: number;
  type?: string;
}

export interface ApiEndpoint {
  id?: number;
  name: string;
  method: string;
  path: string;
  folderId?: number;
  status?: string;
  tags?: string[];
  description?: string;
  parameters?: ApiParameter[];
  requestBody?: ApiRequestBody;
  responses?: ApiResponse[];
}

export interface ApiParameter {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  required?: boolean;
  description?: string;
  schema?: {
    type: string;
    example?: any;
  };
}

export interface ApiRequestBody {
  type: string;
  jsonSchema?: any;
  example?: any;
}

export interface ApiResponse {
  code: number;
  name: string;
  contentType?: string;
  jsonSchema?: any;
}

export interface ImportOpenAPIOptions {
  targetFolderId?: number;
  coverExistApi?: boolean;
  coverExistSchema?: boolean;
  syncFolder?: boolean;
}

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Apifox API Client
 */
export class ApifoxClient {
  private client: AxiosInstance;
  private projectId: string;

  constructor(config: ApifoxConfig) {
    this.projectId = config.projectId;
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Authorization': `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
        'X-Apifox-Api-Version': '2024-03-28',
      },
    });

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        const message = error.response?.data 
          ? JSON.stringify(error.response.data)
          : error.message;
        throw new Error(`Apifox API Error: ${message}`);
      }
    );
  }

  /**
   * Get project details
   */
  async getProject(): Promise<ApiResult<any>> {
    try {
      const response = await this.client.get(`/api/v1/projects/${this.projectId}`);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all folders (directories)
   */
  async getFolders(): Promise<ApiResult<ApiFolder[]>> {
    try {
      const response = await this.client.get(
        `/api/v1/projects/${this.projectId}/api-tree`
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Create folder
   */
  async createFolder(folder: ApiFolder): Promise<ApiResult<ApiFolder>> {
    try {
      const response = await this.client.post(
        `/api/v1/projects/${this.projectId}/api-tree-folders`,
        {
          name: folder.name,
          parentId: folder.parentId || 0,
        }
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get endpoint list
   */
  async getEndpoints(): Promise<ApiResult<ApiEndpoint[]>> {
    try {
      const response = await this.client.get(
        `/api/v1/projects/${this.projectId}/http-apis`
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get endpoint details
   */
  async getEndpoint(apiId: number): Promise<ApiResult<ApiEndpoint>> {
    try {
      const response = await this.client.get(
        `/api/v1/projects/${this.projectId}/http-apis/${apiId}`
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Create endpoint
   */
  async createEndpoint(endpoint: ApiEndpoint): Promise<ApiResult<ApiEndpoint>> {
    try {
      const response = await this.client.post(
        `/api/v1/projects/${this.projectId}/http-apis`,
        {
          name: endpoint.name,
          method: endpoint.method.toUpperCase(),
          path: endpoint.path,
          folderId: endpoint.folderId || 0,
          status: endpoint.status || 'developing',
          description: endpoint.description || '',
          tags: endpoint.tags || [],
          parameters: {
            path: endpoint.parameters?.filter(p => p.in === 'path') || [],
            query: endpoint.parameters?.filter(p => p.in === 'query') || [],
            header: endpoint.parameters?.filter(p => p.in === 'header') || [],
            cookie: endpoint.parameters?.filter(p => p.in === 'cookie') || [],
          },
          requestBody: endpoint.requestBody,
          responses: endpoint.responses || [],
        }
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Update endpoint
   */
  async updateEndpoint(apiId: number, endpoint: Partial<ApiEndpoint>): Promise<ApiResult<ApiEndpoint>> {
    try {
      const response = await this.client.put(
        `/api/v1/projects/${this.projectId}/http-apis/${apiId}`,
        endpoint
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete endpoint
   */
  async deleteEndpoint(apiId: number): Promise<ApiResult<boolean>> {
    try {
      await this.client.delete(
        `/api/v1/projects/${this.projectId}/http-apis/${apiId}`
      );
      return { success: true, data: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Import OpenAPI/Swagger data
   */
  async importOpenAPI(
    openAPISpec: string | object,
    options?: ImportOpenAPIOptions
  ): Promise<ApiResult<any>> {
    try {
      const specData = typeof openAPISpec === 'string' 
        ? openAPISpec 
        : JSON.stringify(openAPISpec);

      const response = await this.client.post(
        `/api/v1/projects/${this.projectId}/import-data`,
        {
          input: specData,
          inputType: 'openapi',
          options: {
            targetFolderId: options?.targetFolderId || 0,
            coverExistApi: options?.coverExistApi ?? true,
            coverExistSchema: options?.coverExistSchema ?? true,
            syncFolder: options?.syncFolder ?? true,
          },
        }
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Import OpenAPI data from URL
   */
  async importOpenAPIFromURL(
    url: string,
    options?: ImportOpenAPIOptions
  ): Promise<ApiResult<any>> {
    try {
      const response = await this.client.post(
        `/api/v1/projects/${this.projectId}/import-data`,
        {
          input: url,
          inputType: 'openapi-url',
          options: {
            targetFolderId: options?.targetFolderId || 0,
            coverExistApi: options?.coverExistApi ?? true,
            coverExistSchema: options?.coverExistSchema ?? true,
            syncFolder: options?.syncFolder ?? true,
          },
        }
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get data model list
   */
  async getSchemas(): Promise<ApiResult<any[]>> {
    try {
      const response = await this.client.get(
        `/api/v1/projects/${this.projectId}/schemas`
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Create data model
   */
  async createSchema(schema: {
    name: string;
    description?: string;
    jsonSchema: any;
    folderId?: number;
  }): Promise<ApiResult<any>> {
    try {
      const response = await this.client.post(
        `/api/v1/projects/${this.projectId}/schemas`,
        {
          name: schema.name,
          description: schema.description || '',
          jsonSchema: schema.jsonSchema,
          folderId: schema.folderId || 0,
        }
      );
      return { success: true, data: response.data?.data || response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Export project as OpenAPI format
   */
  async exportOpenAPI(): Promise<ApiResult<any>> {
    try {
      const response = await this.client.get(
        `/api/v1/projects/${this.projectId}/export-openapi`
      );
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

export default ApifoxClient;
