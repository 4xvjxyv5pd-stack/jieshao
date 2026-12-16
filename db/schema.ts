import {sqliteTable,integer,text,index} from 'drizzle-orm/sqlite-core'
export const inquiries=sqliteTable('inquiries',{
 reference:text('reference').primaryKey(),createdAt:integer('created_at').notNull(),
 customer:text('customer').notNull(),contact:text('contact').notNull(),
 items:text('items').notNull(),note:text('note').notNull(),status:text('status').notNull().default('新询价')
},t=>[index('created_at_idx').on(t.createdAt)])
