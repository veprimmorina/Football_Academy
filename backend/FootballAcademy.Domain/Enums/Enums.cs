namespace FootballAcademy.Domain.Enums;

public enum PlayerStatus { Active = 0, Inactive = 1, Injured = 2, OnLoan = 3 }

public enum DominantFoot { Right = 0, Left = 1, Both = 2 }

public enum PlayerPosition
{
    Goalkeeper = 0,
    RightBack = 1, CenterBack = 2, LeftBack = 3,
    DefensiveMidfielder = 4, CentralMidfielder = 5, AttackingMidfielder = 6,
    RightWinger = 7, LeftWinger = 8,
    Striker = 9, SecondStriker = 10
}

public enum ApplicationStatus { Pending = 0, Approved = 1, Rejected = 2, Waitlist = 3 }

public enum AttendanceStatus { Present = 0, Absent = 1, Late = 2, Excused = 3 }

/// <summary>Player's RSVP to a training/match before it happens.</summary>
public enum ConfirmationStatus { NoResponse = 0, Attending = 1, NotAttending = 2 }

public enum MatchCategory { League = 0, Cup = 1, Friendly = 2, Tournament = 3 }

public enum MatchResult { NotPlayed = 0, Win = 1, Draw = 2, Loss = 3 }

public enum CardType { None = 0, Yellow = 1, SecondYellow = 2, Red = 3 }

public enum EvaluationContext { Training = 0, Match = 1, Monthly = 2 }

public enum NotificationType
{
    Training = 0, Match = 1, ScheduleChange = 2, CoachMessage = 3,
    Payment = 4, Announcement = 5, Evaluation = 6, Badge = 7, General = 8
}

public enum CalendarEventType { Training = 0, Match = 1, Tournament = 2, Special = 3 }

public enum PaymentStatus { Pending = 0, Paid = 1, Overdue = 2, Waived = 3 }

public enum MediaType { Photo = 0, Video = 1, Highlight = 2 }

public enum BadgeType
{
    BestPlayer = 0, MostImproved = 1, TopScorer = 2,
    BestAttendance = 3, FairPlay = 4, RisingStar = 5, Captain = 6
}

public enum ConversationType { Direct = 0, Group = 1, Announcement = 2 }

public enum VideoSessionStatus { Scheduled = 0, Live = 1, Ended = 2, Cancelled = 3 }
