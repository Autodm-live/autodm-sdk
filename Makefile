.PHONY: spec fixtures generate test typescript

spec:
	node scripts/sync-spec.mjs
	$(MAKE) fixtures

fixtures:
	node scripts/extract-fixtures.mjs
	node scripts/make-signature-vectors.mjs

generate:
	pnpm --dir sdks/typescript generate

test: typescript

typescript:
	cd sdks/typescript && cp ../../LICENSE . && pnpm verify
