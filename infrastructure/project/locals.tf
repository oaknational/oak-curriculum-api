locals {
  env_groups = {
    shared  = ["production", "preview"]
    prod    = ["production"]
    preview = ["preview"]
  }

  non_sensitive_vars = flatten([
    for group, target in local.env_groups : [
      for key, value in var.env_vars[group] : {
        key       = key
        value     = value
        target    = target
        sensitive = false
      }
    ]
  ])

  sensitive_env_vars = {
    shared = {
      AUTH_PASSWORD                       = var.AUTH_PASSWORD
      GOOGLE_APPLICATION_CREDENTIALS_JSON = var.GOOGLE_APPLICATION_CREDENTIALS_JSON
      OAK_API_AUTH_TOKEN                  = var.OAK_API_AUTH_TOKEN
      SANITY_AUTH_SECRET                  = var.SANITY_AUTH_SECRET
      UPSTASH_REDIS_REST_TOKEN            = var.UPSTASH_REDIS_REST_TOKEN
    }
    prod = {
      OAK_GRAPHQL_SECRET             = var.OAK_GRAPHQL_SECRET_PROD
      PRISMA_ACCELERATE_DATABASE_URL = var.PRISMA_ACCELERATE_DATABASE_URL_PROD
      DATABASE_URL                   = var.DATABASE_URL_PROD
      DATABASE_CA_CERT               = var.DATABASE_CA_CERT_PROD
    }
    preview = {
      OAK_GRAPHQL_SECRET             = var.OAK_GRAPHQL_SECRET_PREVIEW
      PRISMA_ACCELERATE_DATABASE_URL = var.PRISMA_ACCELERATE_DATABASE_URL_PREVIEW
      DATABASE_URL                   = var.DATABASE_URL_PREVIEW
      DATABASE_CA_CERT               = var.DATABASE_CA_CERT_PREVIEW
    }
  }

  sensitive_vars = flatten([
    for group, target in local.env_groups : [
      for key, value in local.sensitive_env_vars[group] : {
        key       = key
        value     = value
        target    = target
        sensitive = true
      } if value != null
    ]
  ])

  environment_variables = concat(local.non_sensitive_vars, local.sensitive_vars)
}
