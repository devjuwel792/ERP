using System.Linq.Expressions;
using ERP.Domain.Common;
using ERP.Domain.Entities.Finance;
using ERP.Domain.Entities.Identity;
using ERP.Domain.Entities.Organization;
using ERP.Domain.Entities.Purchasing;
using ERP.Domain.Entities.Workflows;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    // Core & Identity
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<Branch> Branches => Set<Branch>();
    public DbSet<ApplicationUser> Users => Set<ApplicationUser>();
    public DbSet<UserRefreshToken> RefreshTokens => Set<UserRefreshToken>();
    public DbSet<ChartOfAccount> ChartOfAccounts => Set<ChartOfAccount>();
    public DbSet<JournalEntry> JournalEntries => Set<JournalEntry>();
    public DbSet<JournalLine> JournalLines => Set<JournalLine>();

    // Supplier Management
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<SupplierCategory> SupplierCategories => Set<SupplierCategory>();
    public DbSet<SupplierDocument> SupplierDocuments => Set<SupplierDocument>();
    public DbSet<SupplierEvaluation> SupplierEvaluations => Set<SupplierEvaluation>();

    // Purchase Requisition
    public DbSet<PurchaseRequisition> PurchaseRequisitions => Set<PurchaseRequisition>();
    public DbSet<PurchaseRequisitionItem> PurchaseRequisitionItems => Set<PurchaseRequisitionItem>();
    public DbSet<PurchaseRequisitionAttachment> PurchaseRequisitionAttachments => Set<PurchaseRequisitionAttachment>();
    public DbSet<PurchaseRequisitionHistory> PurchaseRequisitionHistories => Set<PurchaseRequisitionHistory>();

    // RFQ & Tender
    public DbSet<RequestForQuotation> RequestForQuotations => Set<RequestForQuotation>();
    public DbSet<RFQSupplier> RFQSuppliers => Set<RFQSupplier>();
    public DbSet<RFQItem> RFQItems => Set<RFQItem>();

    // Supplier Quotations
    public DbSet<SupplierQuotation> SupplierQuotations => Set<SupplierQuotation>();
    public DbSet<SupplierQuotationItem> SupplierQuotationItems => Set<SupplierQuotationItem>();
    public DbSet<SupplierQuotationRevision> SupplierQuotationRevisions => Set<SupplierQuotationRevision>();

    // Comparative Statement
    public DbSet<ComparativeStatement> ComparativeStatements => Set<ComparativeStatement>();
    public DbSet<ComparativeStatementItem> ComparativeStatementItems => Set<ComparativeStatementItem>();
    public DbSet<SupplierSelectionEvaluation> SupplierSelectionEvaluations => Set<SupplierSelectionEvaluation>();

    // Purchase Orders
    public DbSet<PurchaseOrder> PurchaseOrders => Set<PurchaseOrder>();
    public DbSet<PurchaseOrderItem> PurchaseOrderItems => Set<PurchaseOrderItem>();
    public DbSet<PurchaseOrderAmendment> PurchaseOrderAmendments => Set<PurchaseOrderAmendment>();

    // Goods Receiving
    public DbSet<GoodsReceivedNote> GoodsReceivedNotes => Set<GoodsReceivedNote>();
    public DbSet<GoodsReceivedNoteItem> GoodsReceivedNoteItems => Set<GoodsReceivedNoteItem>();
    public DbSet<PurchaseInspection> PurchaseInspections => Set<PurchaseInspection>();

    // Purchase Bills & Payments
    public DbSet<PurchaseBill> PurchaseBills => Set<PurchaseBill>();
    public DbSet<PurchaseBillItem> PurchaseBillItems => Set<PurchaseBillItem>();
    public DbSet<PurchaseBillMatch> PurchaseBillMatches => Set<PurchaseBillMatch>();
    public DbSet<PurchasePayment> PurchasePayments => Set<PurchasePayment>();
    public DbSet<PurchasePaymentAllocation> PurchasePaymentAllocations => Set<PurchasePaymentAllocation>();

    // Purchase Returns
    public DbSet<PurchaseReturn> PurchaseReturns => Set<PurchaseReturn>();
    public DbSet<PurchaseReturnItem> PurchaseReturnItems => Set<PurchaseReturnItem>();
    public DbSet<ImportLC> ImportLCs => Set<ImportLC>();

    // Approval Engine
    public DbSet<ApprovalWorkflow> ApprovalWorkflows => Set<ApprovalWorkflow>();
    public DbSet<ApprovalWorkflowStep> ApprovalWorkflowSteps => Set<ApprovalWorkflowStep>();
    public DbSet<ApprovalRule> ApprovalRules => Set<ApprovalRule>();
    public DbSet<ApprovalRequest> ApprovalRequests => Set<ApprovalRequest>();
    public DbSet<ApprovalAssignment> ApprovalAssignments => Set<ApprovalAssignment>();
    public DbSet<ApprovalAction> ApprovalActions => Set<ApprovalAction>();
    public DbSet<ApprovalDelegation> ApprovalDelegations => Set<ApprovalDelegation>();
    public DbSet<ApprovalEscalation> ApprovalEscalations => Set<ApprovalEscalation>();
    public DbSet<ApprovalAuditLog> ApprovalAuditLogs => Set<ApprovalAuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

        // Map PostgreSQL lowercased table names
        modelBuilder.Entity<Company>().ToTable("companies");
        modelBuilder.Entity<Branch>().ToTable("branches");
        modelBuilder.Entity<ApplicationUser>().ToTable("users");
        modelBuilder.Entity<Supplier>().ToTable("businesspartners");
        modelBuilder.Entity<SupplierCategory>().ToTable("suppliercategories");
        modelBuilder.Entity<SupplierDocument>().ToTable("supplierdocuments");
        modelBuilder.Entity<SupplierEvaluation>().ToTable("supplierevaluations");
        modelBuilder.Entity<PurchaseRequisition>().ToTable("purchaserequisitions");
        modelBuilder.Entity<PurchaseRequisitionItem>().ToTable("purchaserequisitionlines");
        modelBuilder.Entity<PurchaseRequisitionAttachment>().ToTable("purchaserequisitionattachments");
        modelBuilder.Entity<PurchaseRequisitionHistory>().ToTable("purchaserequisitionhistories");
        modelBuilder.Entity<RequestForQuotation>().ToTable("requestforquotations");
        modelBuilder.Entity<RFQSupplier>().ToTable("rfqsuppliers");
        modelBuilder.Entity<RFQItem>().ToTable("rfqitems");
        modelBuilder.Entity<SupplierQuotation>().ToTable("supplierquotations");
        modelBuilder.Entity<SupplierQuotationItem>().ToTable("supplierquotationitems");
        modelBuilder.Entity<SupplierQuotationRevision>().ToTable("supplierquotationrevisions");
        modelBuilder.Entity<ComparativeStatement>().ToTable("comparativestatements");
        modelBuilder.Entity<ComparativeStatementItem>().ToTable("comparativestatementitems");
        modelBuilder.Entity<SupplierSelectionEvaluation>().ToTable("supplierselectionevaluations");
        modelBuilder.Entity<PurchaseOrder>().ToTable("purchaseorders");
        modelBuilder.Entity<PurchaseOrderItem>().ToTable("purchaseorderlines");
        modelBuilder.Entity<PurchaseOrderAmendment>().ToTable("purchaseorderamendments");
        modelBuilder.Entity<GoodsReceivedNote>().ToTable("goodsreceivednotes");
        modelBuilder.Entity<GoodsReceivedNoteItem>().ToTable("goodsreceivednotelines");
        modelBuilder.Entity<PurchaseInspection>().ToTable("purchaseinspections");
        modelBuilder.Entity<PurchaseBill>().ToTable("purchases");
        modelBuilder.Entity<PurchaseBillItem>().ToTable("purchaseitems");
        modelBuilder.Entity<PurchaseBillMatch>().ToTable("purchasebillmatches");
        modelBuilder.Entity<PurchasePayment>().ToTable("purchasepayments");
        modelBuilder.Entity<PurchasePaymentAllocation>().ToTable("purchasepaymentallocations");
        modelBuilder.Entity<PurchaseReturn>().ToTable("purchasereturns");
        modelBuilder.Entity<PurchaseReturnItem>().ToTable("purchasereturnitems");
        modelBuilder.Entity<ImportLC>().ToTable("importlcs");
        modelBuilder.Entity<ApprovalWorkflow>().ToTable("approvalworkflows");
        modelBuilder.Entity<ApprovalWorkflowStep>().ToTable("approvalworkflowsteps");
        modelBuilder.Entity<ApprovalRule>().ToTable("approvalrules");
        modelBuilder.Entity<ApprovalRequest>().ToTable("approvalrequests");
        modelBuilder.Entity<ApprovalAssignment>().ToTable("approvalassignments");
        modelBuilder.Entity<ApprovalAction>().ToTable("approvalactions");
        modelBuilder.Entity<ApprovalDelegation>().ToTable("approvaldelegations");
        modelBuilder.Entity<ApprovalEscalation>().ToTable("approvalescalations");
        modelBuilder.Entity<ApprovalAuditLog>().ToTable("approvalauditlogs");

        // Apply Global Query Filters for SoftDelete
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(AuditableEntity).IsAssignableFrom(entityType.ClrType))
            {
                var parameter = Expression.Parameter(entityType.ClrType, "e");
                var isDeletedProperty = Expression.Property(parameter, nameof(AuditableEntity.IsDeleted));
                var compareExpression = Expression.Equal(isDeletedProperty, Expression.Constant(false));
                var lambda = Expression.Lambda(compareExpression, parameter);

                modelBuilder.Entity(entityType.ClrType).HasQueryFilter(lambda);
            }
        }
    }
}
