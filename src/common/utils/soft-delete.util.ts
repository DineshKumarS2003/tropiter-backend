export const softDeleteData = () => ({
  isDeleted: true,
  deletedAt: new Date(),
});

export const notDeletedWhere = {
  isDeleted: false,
} as const;
