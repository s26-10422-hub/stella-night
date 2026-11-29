// External uploads are approved per video, not per publisher's entire channel.
const normalize = value => value.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
export function validateSupplementVideo(track, video, channels) {
  const owner = channels.find(channel => channel.id === video.snippet.channelId);
  const ownChannel = owner?.memberId != null && track.memberIds.includes(owner.memberId);
  const external = track.external;
  const credited = external && external.channelId === video.snippet.channelId
    && external.source === `https://www.youtube.com/watch?v=${track.id}`
    && external.credits.length === track.memberIds.length
    && external.credits.every(credit => credit.trim() && normalize(video.snippet.description ?? '').includes(normalize(credit)));
  const match = video.contentDetails?.duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  const seconds = match ? +(match[1] || 0) * 3600 + +(match[2] || 0) * 60 + +(match[3] || 0) : 0;
  if (track.id !== video.id || (!ownChannel && !credited) || video.status.privacyStatus !== 'public'
    || video.snippet.liveBroadcastContent !== 'none' || (video.liveStreamingDetails && !video.liveStreamingDetails.actualEndTime)
    || !Number.isFinite(Date.parse(video.snippet.publishedAt)) || seconds < 60 || seconds > 1800) {
    throw new Error(`영상 출처 재확인 필요 ${track.id}`);
  }
}
