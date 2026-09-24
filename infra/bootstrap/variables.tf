variable "aws_region" {
  description = "Región donde se crea el bucket del estado Terraform."
  type        = string
  default     = "eu-west-1"
}

variable "state_bucket_name" {
  description = "Nombre globalmente único del bucket S3 para el estado Terraform."
  type        = string
}
