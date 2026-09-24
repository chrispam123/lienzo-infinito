# Bootstrap del estado Terraform

Este módulo crea únicamente el bucket S3 privado que almacenará el estado de
`infra/production`. No crea todavía el bucket del sitio, CloudFront ni OAC.

La primera ejecución se hace con backend local por diseño: el backend remoto no
puede crearse antes de que exista su bucket.

Ejemplo, después de instalar Terraform y configurar credenciales AWS:

```powershell
terraform init
terraform fmt -check
terraform validate
terraform plan -var="state_bucket_name=lienzo-infinito-tfstate-REEMPLAZAR"
terraform apply -var="state_bucket_name=lienzo-infinito-tfstate-REEMPLAZAR"
```

No ejecutar `apply` hasta revisar el plan y confirmar la cuenta AWS y la región.
