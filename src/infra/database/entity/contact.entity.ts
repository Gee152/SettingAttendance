import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm'

@Entity({ name: 'contact', schema: 'public'}) 
export class ContactEntity {
  @PrimaryColumn({ type: 'uuid', name: 'contact_id' })
    public contactID!: string

  @Column({ type: 'varchar', name: 'user_id' })
    public userID!: string

  @Column({ type: 'varchar', name: 'phone_number', length: 15, nullable: true })
    public phoneNumber!: string | null

  @Column({ type: 'varchar', name: 'whatsapp_link', length: 255, nullable: true })
    public whatsappLink!: string | null

  @Column({ type: 'varchar', name: 'name', length: 120 })
    public name!: string

  @Column({ type: 'varchar', name: 'segment', length: 40, default: 'PLANO_SAUDE' })
    public segment!: string

  @Column({ type: 'varchar', name: 'tags', nullable: true, length: 255 })
    public tags!: string[] | null

  @Column({ type: 'jsonb', name: 'metadata', nullable: true })
    public metadata!: Record<string, any> | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamp', nullable: false })
    createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp', nullable: false })
    updatedAt!: Date

    constructor(
      contactID: string,
      userID: string,
      phoneNumber: string | null,
      name: string,
      tags: string[] | null,
      createdAt: Date,
      updatedAt: Date,
      segment: string = 'PLANO_SAUDE',
      whatsappLink: string | null = null,
      metadata: Record<string, any> | null = null,
    ) {
    this.contactID = contactID
    this.userID = userID
    this.phoneNumber = phoneNumber
    this.whatsappLink = whatsappLink
    this.name = name
    this.segment = segment || 'PLANO_SAUDE'
    this.tags = tags
    this.metadata = metadata
    this.createdAt = createdAt
    this.updatedAt = updatedAt
  }
} 