import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm'

@Entity({ schema: 'public', name: 'contract_documents' })
export class ContractDocumentEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'document_id' })
  public documentID!: string

  @Column({ name: 'proposal_id', type: 'uuid' })
  public proposalID!: string

  @Column({ name: 'storage_path', type: 'varchar', length: 500 })
  public storagePath!: string

  @Column({ name: 'original_filename', type: 'varchar', length: 255 })
  public originalFilename!: string

  @Column({ name: 'mime_type', type: 'varchar', length: 100, default: 'application/pdf' })
  public mimeType!: string

  @Column({ name: 'file_size_bytes', type: 'integer' })
  public fileSizeBytes!: number

  @Column({ name: 'file_sha256', type: 'varchar', length: 64, nullable: true })
  public fileSha256!: string | null

  @Column({ name: 'share_token', type: 'varchar', length: 64, unique: true })
  public shareToken!: string

  @Column({ name: 'share_expires_at', type: 'timestamp', nullable: true })
  public shareExpiresAt!: Date | null

  @Column({ name: 'processing_status', type: 'varchar', length: 30, default: 'READY' })
  public processingStatus!: string

  @Column({ name: 'uploaded_by', type: 'varchar', length: 255, nullable: true })
  public uploadedBy!: string | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  public createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  public updatedAt!: Date
}
