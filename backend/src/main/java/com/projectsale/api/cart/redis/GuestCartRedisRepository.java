package com.projectsale.api.cart.redis;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.projectsale.common.exception.AppException;
import com.projectsale.common.exception.ErrorCode;
import java.time.Duration;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class GuestCartRedisRepository {

  public static final String KEY_PREFIX = "cart:guest:";
  public static final Duration SLIDING_TTL = Duration.ofDays(14);

  private static final Logger log = LoggerFactory.getLogger(GuestCartRedisRepository.class);
  private static final Pattern UUID_V4_PATTERN = Pattern.compile(
      "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$");

  private final StringRedisTemplate redisTemplate;
  private final ObjectMapper objectMapper;

  public GuestCartRedisRepository(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
    this.redisTemplate = redisTemplate;
    this.objectMapper = objectMapper;
  }

  public String validateOptionalToken(String rawToken) {
    if (rawToken == null || rawToken.isBlank()) {
      return null;
    }
    String trimmed = rawToken.trim();
    if (!UUID_V4_PATTERN.matcher(trimmed).matches()) {
      throw new AppException(ErrorCode.INVALID_CART_TOKEN);
    }
    return trimmed.toLowerCase(Locale.ROOT);
  }

  public String generateToken() {
    return UUID.randomUUID().toString();
  }

  public Optional<GuestCartData> findAndTouch(String validToken) {
    if (validToken == null) {
      return Optional.empty();
    }
    String redisKey = key(validToken);
    try {
      String payload = redisTemplate.opsForValue().get(redisKey);
      if (payload == null) {
        return Optional.empty();
      }
      redisTemplate.expire(redisKey, SLIDING_TTL);
      return Optional.of(objectMapper.readValue(payload, GuestCartData.class));
    } catch (DataAccessException e) {
      log.error("Failed to read guest cart from Redis", e);
      throw new AppException(ErrorCode.REDIS_ERROR);
    } catch (JsonProcessingException e) {
      log.error("Failed to deserialize guest cart payload", e);
      throw new AppException(ErrorCode.REDIS_ERROR);
    }
  }

  public void save(String validToken, GuestCartData data) {
    String redisKey = key(validToken);
    try {
      String payload = objectMapper.writeValueAsString(data);
      redisTemplate.opsForValue().set(redisKey, payload, SLIDING_TTL);
    } catch (DataAccessException e) {
      log.error("Failed to save guest cart to Redis", e);
      throw new AppException(ErrorCode.REDIS_ERROR);
    } catch (JsonProcessingException e) {
      log.error("Failed to serialize guest cart payload", e);
      throw new AppException(ErrorCode.REDIS_ERROR);
    }
  }

  public void delete(String validToken) {
    if (validToken == null) {
      return;
    }
    try {
      redisTemplate.delete(key(validToken));
    } catch (DataAccessException e) {
      log.error("Failed to delete guest cart from Redis", e);
      throw new AppException(ErrorCode.REDIS_ERROR);
    }
  }

  public static String key(String validToken) {
    return KEY_PREFIX + validToken;
  }
}
