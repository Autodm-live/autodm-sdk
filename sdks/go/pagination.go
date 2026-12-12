package autodm

import (
	"context"
	"iter"
)

// ListParams selects a page. Zero values use the API defaults (page 1, 25 rows, at most 100).
type ListParams struct {
	Page  int
	Limit int
}

func paginate[P any, T any](ctx context.Context, start int, fetch func(context.Context, int) (*P, error), items func(*P) ([]T, int, int)) iter.Seq2[T, error] {
	return func(yield func(T, error) bool) {
		page := max(start, 1)
		for {
			result, err := fetch(ctx, page)
			if err != nil {
				var zero T
				yield(zero, err)
				return
			}
			batch, current, total := items(result)
			for _, item := range batch {
				if !yield(item, nil) {
					return
				}
			}
			if current >= total || len(batch) == 0 {
				return
			}
			page++
		}
	}
}

func listParams(p *ListParams) ListParams {
	if p == nil {
		return ListParams{}
	}
	return *p
}
