import { Types } from "mongoose";
import { getModuleNumber } from "app/components/gallery/moduleNumber";
import { Guide } from "models/guide";
import { Return } from "models/return";

export type StudentGuideReturn = {
  id: string;
  projectName: string;
  guideTitle: string;
  moduleNumber?: number;
  description: string;
  imageUrl: string | null;
  projectUrl: string;
  liveVersion: string;
};

type PopulatedGuideReturn = {
  _id: Types.ObjectId;
  projectName: string;
  comment: string;
  pictureUrl?: string;
  projectUrl: string;
  liveVersion: string;
  guide: {
    title?: string;
    module?: { title: string; number?: number };
  } | null;
};

export async function getStudentGuideReturns(
  studentId: string,
  returnIds?: string[]
): Promise<StudentGuideReturn[]> {
  const filter: Record<string, unknown> = {
    owner: new Types.ObjectId(studentId),
  };
  if (returnIds) {
    const objectIds = returnIds
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id));
    if (objectIds.length === 0) return [];
    filter._id = { $in: objectIds };
  }

  const returns = await Return.find(filter)
    .select("_id projectName comment pictureUrl projectUrl liveVersion guide")
    .populate({ path: "guide", select: "title module", model: Guide })
    .sort({ createdAt: -1 })
    .lean<PopulatedGuideReturn[]>();

  return returns.map((item) => ({
    id: item._id.toString(),
    projectName: item.projectName,
    guideTitle: item.guide?.title ?? "",
    moduleNumber: item.guide?.module
      ? getModuleNumber(item.guide.module)
      : undefined,
    description: item.comment,
    imageUrl: item.pictureUrl ?? null,
    projectUrl: item.projectUrl,
    liveVersion: item.liveVersion,
  }));
}
