namespace FootballAcademy.Application.Common.Mapping;

public static class QueryableExtensions
{
    public static IQueryable<T> Pipe<T>(this IQueryable<T> query, Func<IQueryable<T>, IQueryable<T>> fn)
        => fn(query);
}