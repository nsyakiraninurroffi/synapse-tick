-- AlterTable
ALTER TABLE `Event` ADD COLUMN `layout` JSON NULL;

-- CreateTable
CREATE TABLE `Seat` (
    `id` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `typeId` VARCHAR(191) NOT NULL,
    `section` VARCHAR(8) NOT NULL,
    `row` INTEGER NOT NULL,
    `number` INTEGER NOT NULL,
    `ticketId` VARCHAR(191) NULL,
    UNIQUE INDEX `Seat_ticketId_key`(`ticketId`),
    INDEX `Seat_eventId_typeId_idx`(`eventId`, `typeId`),
    UNIQUE INDEX `Seat_eventId_section_row_number_key`(`eventId`, `section`, `row`, `number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Seat` ADD CONSTRAINT `Seat_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Seat` ADD CONSTRAINT `Seat_typeId_fkey` FOREIGN KEY (`typeId`) REFERENCES `TicketType`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `Seat` ADD CONSTRAINT `Seat_ticketId_fkey` FOREIGN KEY (`ticketId`) REFERENCES `Ticket`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
