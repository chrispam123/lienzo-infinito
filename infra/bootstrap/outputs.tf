output "state_bucket_name" {
  description = "Bucket que almacenará el estado remoto de production."
  value       = aws_s3_bucket.terraform_state.bucket
}

output "state_bucket_arn" {
  description = "ARN del bucket de estado Terraform."
  value       = aws_s3_bucket.terraform_state.arn
}
