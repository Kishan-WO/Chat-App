/*
  Warnings:

  - You are about to drop the column `delivered` on the `Message` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Message" DROP COLUMN "delivered";

-- AlterTable
ALTER TABLE "RoomMember" ADD COLUMN     "leftAt" TIMESTAMP(3);
