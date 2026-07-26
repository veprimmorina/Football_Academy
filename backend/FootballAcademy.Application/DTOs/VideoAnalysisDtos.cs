namespace FootballAcademy.Application.DTOs;

public record CreateVideoRequest(
    string Title,
    string VideoUrl,
    double Duration);

public record VideoDto(
    int Id,
    int? MatchId,
    string Title,
    string VideoUrl,
    double Duration,
    DateTime CreatedAt);

public record CreateVideoClipRequest(
    int VideoId,
    int PlayerId,
    string TagType,
    double TimestampStart,
    double TimestampEnd,
    string? Notes);

public record VideoClipDto(
    int Id,
    int VideoId,
    int PlayerId,
    string? PlayerName,
    string TagType,
    double TimestampStart,
    double TimestampEnd,
    string? Notes,
    DateTime CreatedAt);

public record VideoTimelineClipDto(
    int Id,
    int PlayerId,
    string? PlayerName,
    string TagType,
    double TimestampStart,
    double TimestampEnd,
    string? Notes,
    IReadOnlyList<VideoOverlayDto> Overlays);

public record VideoTimelineDto(
    int VideoId,
    string VideoTitle,
    string VideoUrl,
    double Duration,
    IReadOnlyList<VideoTimelineClipDto> Clips);

public record CreateVideoOverlayRequest(
    int ClipId,
    double FrameTimestamp,
    string JsonCanvasData);

public record VideoOverlayDto(
    int Id,
    int ClipId,
    double FrameTimestamp,
    string JsonCanvasData,
    DateTime CreatedAt);
