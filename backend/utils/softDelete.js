export default function softDelete(schema) {
  schema.add({
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  });
  const hideDeleted = function () {
    if (this.getFilter().isDeleted === undefined) {
      this.where({ isDeleted: { $ne: true } });
    }
  };

  schema.pre(/^find/, hideDeleted);
  schema.pre("countDocuments", hideDeleted);
  schema.pre("updateOne", hideDeleted);
  schema.pre("updateMany", hideDeleted);

  schema.pre("aggregate", function () {
    this.pipeline().unshift({ $match: { isDeleted: { $ne: true } } });
  });

  schema.statics.softDeleteById = function (id) {
    return this.findByIdAndUpdate(
      id,
      { isDeleted: true, deletedAt: new Date() },
      { returnDocument: "after" }
    );
  };
}