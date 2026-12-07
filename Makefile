migrate:
	pnpm --filter @beybladeluan/api db:migrate

generate:
	pnpm --filter @beybladeluan/api db:generate

seed:
	pnpm --filter @beybladeluan/api db:seed

studio:
	pnpm --filter @beybladeluan/api db:studio

check-types:
	pnpm --filter @beybladeluan/api db:generate && \
	pnpm --filter @beybladeluan/web check-types && \
	pnpm --filter @beybladeluan/api check-types
