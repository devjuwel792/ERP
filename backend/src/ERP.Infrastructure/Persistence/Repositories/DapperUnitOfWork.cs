using System.Collections.Concurrent;
using System.Data;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Common;
using ERP.Domain.Interfaces;

namespace ERP.Infrastructure.Persistence.Repositories;

public class DapperUnitOfWork : IUnitOfWork
{
    private readonly IDbConnection _connection;
    private readonly ConcurrentDictionary<Type, object> _repositories = new();
    private IDbTransaction? _transaction;

    public DapperUnitOfWork(IDbConnectionFactory connectionFactory)
    {
        _connection = connectionFactory.CreateConnection();
        if (_connection.State != ConnectionState.Open)
        {
            _connection.Open();
        }
    }

    public IRepository<T> Repository<T>() where T : BaseEntity
    {
        return (IRepository<T>)_repositories.GetOrAdd(
            typeof(T),
            _ => new DapperGenericRepository<T>(_connection, _transaction)
        );
    }

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        // In Dapper, changes are executed directly against the connection / transaction
        return Task.FromResult(1);
    }

    public Task BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction == null)
        {
            _transaction = _connection.BeginTransaction();
            _repositories.Clear(); // Repositories need current active transaction
        }
        return Task.CompletedTask;
    }

    public Task CommitTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction != null)
        {
            try
            {
                _transaction.Commit();
            }
            finally
            {
                _transaction.Dispose();
                _transaction = null;
                _repositories.Clear();
            }
        }
        return Task.CompletedTask;
    }

    public Task RollbackTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_transaction != null)
        {
            try
            {
                _transaction.Rollback();
            }
            finally
            {
                _transaction.Dispose();
                _transaction = null;
                _repositories.Clear();
            }
        }
        return Task.CompletedTask;
    }

    public void Dispose()
    {
        _transaction?.Dispose();
        _connection?.Dispose();
        GC.SuppressFinalize(this);
    }
}

