-- CreateTable
CREATE TABLE "sterilization_status_history" (
    "id" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "from_status" "SterilizationStatus",
    "to_status" "SterilizationStatus" NOT NULL,
    "changed_by_user_id" INTEGER,
    "note" TEXT,
    "expected_delivery_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sterilization_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sterilization_status_history_unit_id_created_at_idx" ON "sterilization_status_history"("unit_id", "created_at");

-- AddForeignKey
ALTER TABLE "sterilization_status_history" ADD CONSTRAINT "sterilization_status_history_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "sterilization_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
