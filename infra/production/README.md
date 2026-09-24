# Infraestructura de producción

Este módulo gestionará el bucket S3 privado del sitio y CloudFront con OAC.
El estado se almacena remotamente en el bucket creado por `bootstrap`.

## Inicialización del backend

1. Copia `backend.hcl.example` como `backend.hcl`.
2. Sustituye el nombre del bucket por el bucket creado por `bootstrap`.
3. Inicializa Terraform sin guardar valores de entorno en Git:

```powershell
terraform init -backend-config=backend.hcl
terraform fmt -check
terraform validate
```

El primer `terraform init` remoto se hará únicamente después de crear y
verificar el bucket de estado. No usar `terraform apply` en este bloque todavía.
