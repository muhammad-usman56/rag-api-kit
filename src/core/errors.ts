export class RagError extends Error {
  constructor(
    message: string,
    public readonly code: string
  ) {
    super(message);
    this.name = "RagError";
    Object.setPrototypeOf(this, RagError.prototype);
  }
}

export class SecurityError extends RagError {
  constructor(
    message: string,
    public readonly pattern?: string,
    public readonly reason?: string
  ) {
    super(message, "SECURITY_VIOLATION");
    this.name = "SecurityError";
    Object.setPrototypeOf(this, SecurityError.prototype);
  }
}

export class EmbeddingError extends RagError {
  constructor(message: string, public readonly cause?: unknown) {
    super(message, "EMBEDDING_ERROR");
    this.name = "EmbeddingError";
    Object.setPrototypeOf(this, EmbeddingError.prototype);
  }
}

export class VectorStoreError extends RagError {
  constructor(message: string, public readonly cause?: unknown) {
    super(message, "VECTOR_STORE_ERROR");
    this.name = "VectorStoreError";
    Object.setPrototypeOf(this, VectorStoreError.prototype);
  }
}

export class CacheError extends RagError {
  constructor(message: string, public readonly cause?: unknown) {
    super(message, "CACHE_ERROR");
    this.name = "CacheError";
    Object.setPrototypeOf(this, CacheError.prototype);
  }
}

export class ConfigurationError extends RagError {
  constructor(message: string) {
    super(message, "CONFIGURATION_ERROR");
    this.name = "ConfigurationError";
    Object.setPrototypeOf(this, ConfigurationError.prototype);
  }
}
