#!/bin/bash

FEATURE="$1"

if [[ -z "$FEATURE" ]]; then
    echo "Usage: $0 <feature-name>"
    exit 1
fi

FEATURE_DIR="src/features/$FEATURE"

if [[ -d "$FEATURE_DIR" ]]; then
    echo "Error: Feature '$FEATURE' already exists."
    exit 1
fi

mkdir -p "$FEATURE_DIR"

ROUTE_FILE="${FEATURE}.route"
FEATURE_PASCAL="${FEATURE^}"
INTERFACE_NAME="I${FEATURE_PASCAL}"
INTERFACE_FILE="${FEATURE}.interface"
SERVICE_INSTANCE="${FEATURE}Service"
SERVICE_NAME="${FEATURE_PASCAL}Service"
SERVICE_FILE="${FEATURE}.service.ts"
CONTROLLER_INSTANCE="${FEATURE}Controller"
CONTROLLER_NAME="${FEATURE_PASCAL}Controller"
CONTROLLER_FILE="${FEATURE}.controller"
MODULE_FILE="${FEATURE}.module"
REPOSITORY_INSTANCE="${FEATURE}Repository"

REGISTRY_MESSAGE="Add this property \`${FEATURE_PASCAL}: IBaseRepository<${INTERFACE_NAME}>\` to the RepoRegistry interface in \`src/core/ports/RepoRegistry.d.ts\`"

ROUTER_MESSAGE="Add the ${FEATURE} route to the app (e.g. app.use('/api/v4/${FEATURE}', ${FEATURE}Router)) or merge it with another feature router."

create_route() {
    cat > "${FEATURE_DIR}/${ROUTE_FILE}.ts" <<EOF
import express from 'express'
import { ${CONTROLLER_INSTANCE} } from './${MODULE_FILE}'

const router = express.Router()

// ${ROUTER_MESSAGE}
/**
router.get('/', ${CONTROLLER_INSTANCE}.findAll)
router.post('/', ${CONTROLLER_INSTANCE}.create)
router.patch('/:id', ${CONTROLLER_INSTANCE}.update)
router.delete('/:id', ${CONTROLLER_INSTANCE}.delete)
*/

export default router
EOF
}

create_controller() {
	cat > "${FEATURE_DIR}/${CONTROLLER_FILE}.ts" <<EOF
import { ${SERVICE_NAME} } from './${SERVICE_FILE}'
import { ${INTERFACE_NAME} } from './${INTERFACE_FILE}'
import { BaseController } from '../../core/controllers/base.controller'

export class ${CONTROLLER_NAME} extends BaseController<${INTERFACE_NAME}, ${SERVICE_NAME}> {
  constructor(${SERVICE_INSTANCE}: ${SERVICE_NAME}) {
    super(${SERVICE_INSTANCE})
  }
}
EOF
}

create_service() {
	local SELECTOR="select${FEATURE_PASCAL}"

	cat > "${FEATURE_DIR}/${SERVICE_FILE}.ts" <<EOF 
import { ${INTERFACE_NAME} } from './${INTERFACE_FILE}'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'

export class ${SERVICE_NAME} extends BaseService<${INTERFACE_NAME}> {
  constructor(
    protected readonly ${REPOSITORY_INSTANCE}: IBaseRepository<${INTERFACE_NAME}>
  ) {
    const ${SELECTOR}: SelectConfig<${INTERFACE_NAME}> = {
      ...commonSelector,
      // Add feature model fields
    }
    super(${REPOSITORY_INSTANCE}, ${SELECTOR}, '${FEATURE}')
  }
}
EOF
}

create_interface() {
	cat > "${FEATURE_DIR}/${INTERFACE_FILE}.d.ts" <<EOF
export interface ${INTERFACE_NAME} {
  id: string
  // Add the feature model signatures
}
EOF
}

create_module() {
	cat > "${FEATURE_DIR}/${MODULE_FILE}.ts" <<EOF
import { composer } from '../../config/ormModule'
import { ${CONTROLLER_NAME} } from './${CONTROLLER_FILE}'
import { ${SERVICE_NAME} } from './${SERVICE_FILE}'

// "$REGISTRY_MESSAGE"

const { repository: ${REPOSITORY_INSTANCE}, service: ${SERVICE_INSTANCE}, controller: ${CONTROLLER_INSTANCE} } =
  composer.createModule('${FEATURE_PASCAL}', ${SERVICE_NAME}, ${CONTROLLER_NAME}, {
    injectIntoService: [], // Add additional dependencies injected into ${SERVICE_NAME}
    injectIntoController: [] // Add additional dependencies injected into ${CONTROLLER_NAME} 
  })

export { ${REPOSITORY_INSTANCE}, ${SERVICE_INSTANCE}, ${CONTROLLER_INSTANCE} }
EOF
}

update_repo_registry() {
	local REGISTRY_FILE="src/core/ports/RepoRegistry.d.ts"
	local IMPORT_PATH="../../features/${FEATURE}/${INTERFACE_FILE}"
	local IMPORT_LINE="import { ${INTERFACE_NAME} } from '${IMPORT_PATH}'"
	local PROPERTY_LINE="  ${FEATURE_PASCAL}: IBaseRepository<${INTERFACE_NAME}>"
	
	# Add import if it doesn't already exist.
    if ! grep -Fq "$IMPORT_LINE" "$REGISTRY_FILE"; then
        awk -v import_line="$IMPORT_LINE" '
            /^export interface RepoRegistry/ && !added {
                print import_line
                added = 1
            }
            { print }
        ' "$REGISTRY_FILE" > "${REGISTRY_FILE}.tmp"

        mv "${REGISTRY_FILE}.tmp" "$REGISTRY_FILE"
    fi

    # Add repository property if it doesn't already exist.
    if ! grep -Fq "$PROPERTY_LINE" "$REGISTRY_FILE"; then
        awk -v property_line="$PROPERTY_LINE" '
            /^}/ {
                print property_line
            }
            { print }
        ' "$REGISTRY_FILE" > "${REGISTRY_FILE}.tmp"

        mv "${REGISTRY_FILE}.tmp" "$REGISTRY_FILE"
    fi
}

create_interface
update_repo_registry
create_service
create_controller
create_module
create_route

if ! grep -Fq "${FEATURE_PASCAL}: IBaseRepository<${INTERFACE_NAME}>" src/core/ports/RepoRegistry.d.ts; then
    echo "// $REGISTRY_MESSAGE" >> src/core/ports/RepoRegistry.d.ts
fi

echo "Feature '$FEATURE' created successfully."

