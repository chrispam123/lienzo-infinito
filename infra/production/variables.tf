variable "aws_region" {
  description = "Región de los recursos regionales; CloudFront será global."
  type        = string
  default     = "eu-west-1"
}

variable "app_bucket_name" {
  description = "Nombre globalmente único del bucket privado que alojará la aplicación."
  type        = string
}

variable "terraform_state_bucket_name" {
  description = "Bucket S3 que contiene el estado remoto de production."
  type        = string
  default     = "lienzo-infinito-tfstate-madrid"
}

variable "cloudfront_price_class" {
  description = "Clase de precios de CloudFront. PriceClass_100 limita las regiones edge para reducir costes."
  type        = string
  default     = "PriceClass_100"
}

variable "github_repository" {
  description = "Identificador OIDC del repositorio GitHub autorizado para asumir el rol de despliegue."
  type        = string
  default     = "chrispam123@17833389/lienzo-infinito@1384796023"
}

variable "github_branch" {
  description = "Rama autorizada para los despliegues automáticos."
  type        = string
  default     = "main"
}

variable "github_environment" {
  description = "Entorno GitHub autorizado para aplicar infraestructura."
  type        = string
  default     = "production"
}
