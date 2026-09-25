data "aws_caller_identity" "current" {}

# Rol que GitHub Actions utilizará para ejecutar Terraform sobre la infraestructura.
# Se mantiene separado del rol de contenido, que solo publica dist/.
resource "aws_iam_role" "github_actions_terraform" {
  name = "lienzo-infinito-github-actions-terraform"

  # GitHub solo puede asumir este rol desde el repositorio y rama autorizados.
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = {
        Federated = aws_iam_openid_connect_provider.github.arn
      }
      Action = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
        }
        StringLike = {
          # main permite aplicar infraestructura; pull_request permite generar
          # planes de revisión sin modificar AWS.
          "token.actions.githubusercontent.com:sub" = [
            "repo:${var.github_repository}:ref:refs/heads/${var.github_branch}",
            "repo:${var.github_repository}:pull_request",
            "repo:${var.github_repository}:environment:${var.github_environment}"
          ]
        }
      }
    }]
  })

  tags = {
    Name      = "lienzo-infinito-github-actions-terraform"
    Project   = "lienzo-infinito"
    Purpose   = "terraform-infrastructure"
    ManagedBy = "terraform"
  }
}

# Política de infraestructura: suficientemente amplia para evitar fricción,
# pero limitada al proyecto y a los servicios que Terraform administra.
resource "aws_iam_role_policy" "github_actions_terraform" {
  name = "lienzo-infinito-github-actions-terraform-policy"
  role = aws_iam_role.github_actions_terraform.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "ManageApplicationBucket"
        Effect = "Allow"
        Action = "s3:*"
        Resource = [
          "arn:aws:s3:::${var.app_bucket_name}",
          "arn:aws:s3:::${var.app_bucket_name}/*"
        ]
      },
      {
        Sid    = "ManageTerraformStateObjects"
        Effect = "Allow"
        Action = [
          "s3:GetBucketLocation",
          "s3:ListBucket"
        ]
        Resource = "arn:aws:s3:::${var.terraform_state_bucket_name}"
      },
      {
        Sid    = "ManageTerraformStateFiles"
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:GetObjectVersion"
        ]
        Resource = "arn:aws:s3:::${var.terraform_state_bucket_name}/*"
      },
      {
        Sid      = "ManageCloudFront"
        Effect   = "Allow"
        Action   = "cloudfront:*"
        Resource = "*"
      },
      {
        Sid    = "ReadAndManageProjectRoles"
        Effect = "Allow"
        Action = [
          "iam:GetRole",
          "iam:CreateRole",
          "iam:UpdateRole",
          "iam:DeleteRole",
          "iam:UpdateAssumeRolePolicy",
          "iam:TagRole",
          "iam:UntagRole",
          "iam:PutRolePolicy",
          "iam:GetRolePolicy",
          "iam:DeleteRolePolicy",
          "iam:ListRolePolicies",
          "iam:ListAttachedRolePolicies"
        ]
        Resource = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:role/lienzo-infinito-*"
      },
      {
        Sid    = "ManageGitHubOidcProvider"
        Effect = "Allow"
        Action = [
          "iam:GetOpenIDConnectProvider",
          "iam:CreateOpenIDConnectProvider",
          "iam:UpdateOpenIDConnectProviderThumbprint",
          "iam:DeleteOpenIDConnectProvider",
          "iam:TagOpenIDConnectProvider",
          "iam:UntagOpenIDConnectProvider"
        ]
        Resource = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:oidc-provider/token.actions.githubusercontent.com"
      }
    ]
  })
}
