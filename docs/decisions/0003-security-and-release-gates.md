# 0003: Repository security and human release gates

Status: repository controls implemented for review; product security controls
remain planned.

## Context

The user prohibits secrets, unauthorized GitHub changes, cloud resources, and
deployment. AI review alone cannot prove tenant isolation or secure key
handling.

## Decision

Ignore generated and sensitive local files, scan maintained secret patterns, pin
Actions by SHA, and give the quality workflow read-only repository permissions.
It has no deploy, publishing, merge, or push step. Review dependency updates
manually. Production credentials must not be introduced into this development
workflow.

Future security-sensitive work needs real negative tests for RLS, identity,
webhooks, tokens, quotas, and grounded answers, followed by the proposed
specialized human review before customer data is admitted. The user approves the
final SHA.

## Alternatives and consequences

A green CI run is not authorization to release. GitHub paid-plan protection
availability must be checked before assuming an enforced private-repository
gate. Secretlint does not scan Git history or guarantee detection of all
secrets.

## Validation and gates

The scanner must reject a temporary synthetic credential and accept a clean
file. Local Git state and commits are inspected before completion. Push, merge,
resource creation, and deployment remain unauthorized after this foundation
task.
