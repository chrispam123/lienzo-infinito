variable "aws_region" {
  description = "Región de los recursos regionales; CloudFront será global."
  type        = string
  default     = "eu-west-1"
}

variable "app_bucket_name" {
  description = "Nombre globalmente único del bucket privado que alojará la aplicación."
  type        = string
}

variable "cloudfront_price_class" {
  description = "Clase de precios de CloudFront. PriceClass_100 limita las regiones edge para reducir costes."
  type        = string
  default     = "PriceClass_100"
}
