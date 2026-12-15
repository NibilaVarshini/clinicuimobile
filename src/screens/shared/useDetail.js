import useAsync from '../../hooks/useAsync';

/** Loads one record for a detail screen from route.params.id. */
export default function useDetail(route, loader) {
  const id = route.params?.id;
  return useAsync(() => loader(id), [id]);
}
