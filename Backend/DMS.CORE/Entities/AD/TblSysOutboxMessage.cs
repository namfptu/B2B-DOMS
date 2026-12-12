using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DMS.CORE.Entities.AD
{
    [Table("T_SYS_OUTBOX_MESSAGE")]
    public class TblSysOutboxMessage
    {
        [Key]
        [Column("ID")]
        public Guid Id { get; set; }

        [Required]
        [MaxLength(100)]
        [Column("EVENT_TYPE")]
        public string EventType { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        [Column("AGGREGATE_TYPE")]
        public string AggregateType { get; set; } = "PO";

        [Required]
        [MaxLength(100)]
        [Column("AGGREGATE_ID")]
        public string AggregateId { get; set; } = string.Empty;

        [Required]
        [Column("PAYLOAD")]
        public string Payload { get; set; } = string.Empty;

        [Column("OCCURRED_ON")]
        public DateTime OccurredOn { get; set; }

        [Column("PROCESSED_ON")]
        public DateTime? ProcessedOn { get; set; }

        [Column("RETRY_COUNT")]
        public int RetryCount { get; set; }

        [Column("ERROR")]
        public string? Error { get; set; }

        [Required]
        [MaxLength(20)]
        [Column("STATUS")]
        public string Status { get; set; } = "Pending";
    }
}
