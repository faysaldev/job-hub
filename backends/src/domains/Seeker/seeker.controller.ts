import { Response } from "express";
import type { AppRequest as Request } from "../../types/protected-request";
import {
  createSeekerService,
  getAllSeekersService,
  getSeekerService,
  getSeekerByUserIdService,
  updateSeekerByUserIdService,
  getActivityLogsService,
} from "./seeker.services";
import { asyncHandler } from "../../lib/errorsHandle";
import { AppError } from "../../lib/errors";
import httpStatus from "http-status";
import { response } from "../../lib/response";
import { ProtectedRequest } from "../../types/protected-request";

export const createSeeker = asyncHandler(
  async (req: Request, res: Response) => {
    const seekerData = { ...req.body };
    const protectedReq = req as ProtectedRequest;

    if (protectedReq.user) {
      seekerData.userId = protectedReq.user._id;
    }

    const seeker = await createSeekerService(seekerData);

    res.status(httpStatus.CREATED).json(
      response({
        message: "Seeker profile created successfully",
        status: "OK",
        statusCode: httpStatus.CREATED,
        data: seeker,
      }),
    );
  },
);

export const getSeeker = asyncHandler(async (req: Request, res: Response) => {
  const protectedReq = req as ProtectedRequest;

  const seeker = await getSeekerByUserIdService(
    protectedReq.user?._id as string,
  );

  if (!seeker) {
    throw new AppError("Seeker profile not found", httpStatus.NOT_FOUND);
  }

  res.status(httpStatus.OK).json(
    response({
      message: "Seeker profile retrieved successfully",
      status: "OK",
      statusCode: httpStatus.OK,
      data: seeker,
    }),
  );
});

export const getAllSeekers = asyncHandler(
  async (req: Request, res: Response) => {
    const seekers = await getAllSeekersService(req.query, (req as ProtectedRequest).user);

    res.status(httpStatus.OK).json(
      response({
        message: "Seekers retrieved successfully",
        status: "OK",
        statusCode: httpStatus.OK,
        data: seekers,
      }),
    );
  },
);

export const updateSeeker = asyncHandler(
  async (req: Request, res: Response) => {
    const protectedReq = req as ProtectedRequest;

    if (!protectedReq.user?._id) {
      throw new AppError("Unauthorized", httpStatus.UNAUTHORIZED);
    }

    const seekerData = { ...req.body };
    const updatedSeeker = await updateSeekerByUserIdService(
      protectedReq.user._id,
      seekerData,
    );

    if (!updatedSeeker) {
      throw new AppError("Seeker profile not found", httpStatus.NOT_FOUND);
    }

    res.status(httpStatus.OK).json(
      response({
        message: "Seeker profile updated successfully",
        status: "OK",
        statusCode: httpStatus.OK,
        data: updatedSeeker,
      }),
    );
  },
);

export const getSeekerById = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const seeker = await getSeekerService(id, (req as ProtectedRequest).user);

    if (!seeker) {
      throw new AppError("Seeker profile not found", httpStatus.NOT_FOUND);
    }

    res.status(httpStatus.OK).json(
      response({
        message: "Seeker profile retrieved successfully",
        status: "OK",
        statusCode: httpStatus.OK,
        data: seeker,
      }),
    );
  },
);

export const getActivities = asyncHandler(
  async (req: Request, res: Response) => {
    const protectedReq = req as ProtectedRequest;
    const userId = protectedReq.user?._id;

    const activities = await getActivityLogsService(userId as string);

    res.status(httpStatus.OK).json(
      response({
        message: "Recent activities retrieved successfully",
        status: "OK",
        statusCode: httpStatus.OK,
        data: activities,
      }),
    );
  },
);
