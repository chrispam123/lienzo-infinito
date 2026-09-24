resource "aws_s3_bucket" "app" {
  bucket        = var.app_bucket_name
  force_destroy = false

  tags = {
    Name      = var.app_bucket_name
    Project   = "lienzo-infinito"
    Purpose   = "static-application"
    ManagedBy = "terraform"
  }
}

resource "aws_s3_bucket_ownership_controls" "app" {
  bucket = aws_s3_bucket.app.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_public_access_block" "app" {
  bucket = aws_s3_bucket.app.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "app" {
  bucket = aws_s3_bucket.app.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_versioning" "app" {
  # Conserva versiones de los archivos para facilitar recuperación y rollback.
  bucket = aws_s3_bucket.app.id

  versioning_configuration {
    status = "Enabled"
  }
}

# Identidad que permite a CloudFront leer el bucket sin hacerlo público.
resource "aws_cloudfront_origin_access_control" "app" {
  name                              = "${var.app_bucket_name}-oac"
  description                       = "Acceso privado de CloudFront al bucket de lienzo-infinito"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# Distribución CDN global que sirve la aplicación mediante HTTPS.
resource "aws_cloudfront_distribution" "app" {
  enabled             = true
  comment             = "CloudFront para lienzo-infinito"
  default_root_object = "index.html"
  price_class         = var.cloudfront_price_class

  # CloudFront utiliza el endpoint regional del bucket S3 como origen privado.
  origin {
    domain_name              = aws_s3_bucket.app.bucket_regional_domain_name
    origin_id                = "s3-${aws_s3_bucket.app.id}"
    origin_access_control_id = aws_cloudfront_origin_access_control.app.id

    # Se deja vacío porque la autorización se realiza mediante OAC y SigV4.
    s3_origin_config {
      origin_access_identity = ""
    }
  }

  # Punto de entrada de la SPA cuando se visita la raíz del dominio CloudFront.
  default_cache_behavior {
    target_origin_id       = "s3-${aws_s3_bucket.app.id}"
    viewer_protocol_policy = "redirect-to-https"
    compress               = true

    allowed_methods = ["GET", "HEAD", "OPTIONS"]
    cached_methods  = ["GET", "HEAD"]

    forwarded_values {
      # La aplicación es estática; no necesitamos reenviar cookies ni query strings.
      query_string = false

      cookies {
        forward = "none"
      }
    }

    min_ttl     = 0
    default_ttl = 3600
    max_ttl     = 86400
  }

  # Permite que las rutas internas de React funcionen al recargar la página.
  custom_error_response {
    error_code            = 403
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 0
  }

  custom_error_response {
    error_code            = 404
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 0
  }

  restrictions {
    # CloudFront exige declarar una política geográfica aunque no limitemos países.
    geo_restriction {
      restriction_type = "none"
    }
  }

  # Usa el certificado HTTPS predeterminado de CloudFront mientras no haya dominio propio.
  viewer_certificate {
    cloudfront_default_certificate = true
    minimum_protocol_version       = "TLSv1.2_2021"
  }

  tags = {
    Name      = "lienzo-infinito-cloudfront"
    Project   = "lienzo-infinito"
    Purpose   = "cdn"
    ManagedBy = "terraform"
  }
}

# Política que permite leer objetos únicamente a esta distribución CloudFront.
resource "aws_s3_bucket_policy" "app" {
  bucket = aws_s3_bucket.app.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid    = "AllowCloudFrontServicePrincipalReadOnly"
      Effect = "Allow"
      Principal = {
        Service = "cloudfront.amazonaws.com"
      }
      Action   = "s3:GetObject"
      Resource = "${aws_s3_bucket.app.arn}/*"
      Condition = {
        StringEquals = {
          "AWS:SourceArn" = aws_cloudfront_distribution.app.arn
        }
      }
    }]
  })
}
