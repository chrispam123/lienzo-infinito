output "app_bucket_name" {
  description = "Nombre del bucket privado de la aplicación."
  value       = aws_s3_bucket.app.bucket
}

output "app_bucket_arn" {
  description = "ARN del bucket privado de la aplicación."
  value       = aws_s3_bucket.app.arn
}

output "cloudfront_distribution_id" {
  description = "Identificador de la distribución CloudFront para futuras invalidaciones."
  value       = aws_cloudfront_distribution.app.id
}

output "cloudfront_domain_name" {
  description = "Dominio temporal HTTPS de CloudFront."
  value       = aws_cloudfront_distribution.app.domain_name
}
