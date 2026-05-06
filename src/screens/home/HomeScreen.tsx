// ─────────────────────────────────────────────
//  HomeScreen — Main feed screen
// ─────────────────────────────────────────────
import React, { useCallback, useEffect } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  ListRenderItem,
} from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Post }          from '../../types';
import { useFeed }       from '../../hooks/useFeed';
import { useFeedStore }  from '../../store/feedStore';
import { MOCK_STORIES }  from '../../data/mockData';
import { NAV, HEADER }   from '../../global/constants';

import { FeedHeader }    from '../../components/feed/FeedHeader';
import { StoriesRow }    from '../../components/stories/StoriesRow';
import { PostCard }      from '../../components/feed/PostCard';
import { BottomNavBar }  from '../../components/navigation/BottomNavBar';
import { FeedSkeleton }  from '../../components/loaders/SkeletonLoader';
import { DynamicBackground } from '../../components/feed/DynamicBackground';

import { Colors }        from '../../theme/colors';
import { Gradients }     from '../../theme/gradients';

// ── List header: Header + Stories ───────────────
const ListHeaderComponent = ({ topInset }: { topInset: number }) => (
  <View style={[styles.listHeader, { paddingTop: topInset }]}>
    <FeedHeader />
    <StoriesRow stories={MOCK_STORIES} />
    {/* Subtle separator */}
    <View style={styles.separator} />
  </View>
);

// ── List footer: loading indicator ────────────
const ListFooterComponent: React.FC<{ loading: boolean }> = ({ loading }) =>
  loading ? (
    <View style={styles.footer}>
      <ActivityIndicator color={Colors.accent.purple} size="small" />
    </View>
  ) : null;

// ── Main HomeScreen ────────────────────────────
export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {
    posts, isLoading, isRefreshing,
    loadFeed, refreshFeed, loadMore,
    handleLike, handleBookmark,
  } = useFeed();

  // Load feed on mount
  useEffect(() => {
    loadFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { setActivePostUrl } = useFeedStore();

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      // Prioritize an item that is fully visible, or fallback to the first visible
      const activeItem = viewableItems.find((v: any) => v.isViewable)?.item || viewableItems[0].item;
      if (activeItem && activeItem.imageUrl) {
        setActivePostUrl(activeItem.imageUrl);
      }
    }
  }, [setActivePostUrl]);

  const viewabilityConfig = {
    itemVisiblePercentThreshold: 50,
  };

  // ── Render a single post card ────────────────
  const renderItem: ListRenderItem<Post> = useCallback(
    ({ item, index }) => (
      <PostCard
        post={item}
        index={index}
        scrollY={scrollY}
        onLike={handleLike}
        onBookmark={handleBookmark}
      />
    ),
    [handleLike, handleBookmark, scrollY],
  );

  const keyExtractor = useCallback((item: Post) => item.id, []);

  const onEndReached = useCallback(() => {
    loadMore();
  }, [loadMore]);

  // ── Pull-to-refresh control ──────────────────
  const refreshControl = (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={refreshFeed}
      tintColor={Colors.accent.purple}
      colors={[Colors.accent.purple, Colors.accent.pink]}
      progressBackgroundColor="rgba(18,18,26,0.95)"
    />
  );

  // ── Bottom padding so last card clears NavBar ─
  const bottomPad = NAV.height + NAV.bottomOffset + 12;

  return (
    <View style={styles.root}>
      <DynamicBackground />
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      {/* ── Feed list ── */}
      {isLoading && posts.length === 0 ? (
        <View style={[styles.skeletonWrapper, { paddingTop: insets.top }]}>
          <FeedHeader />
          <FeedSkeleton />
        </View>
      ) : (
        <Animated.FlatList
          data={posts}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={<ListHeaderComponent topInset={insets.top} />}
          ListFooterComponent={<ListFooterComponent loading={isLoading && posts.length > 0} />}
          refreshControl={refreshControl}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingTop:    0,
              paddingBottom: bottomPad + insets.bottom,
            },
          ]}
          showsVerticalScrollIndicator={false}
          // Perf
          removeClippedSubviews
          maxToRenderPerBatch={4}
          windowSize={8}
          initialNumToRender={3}
          updateCellsBatchingPeriod={50}
        />
      )}

      {/* ── Floating bottom navigation ── */}
      <BottomNavBar />
    </View>
  );
};

// ── Styles ─────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: '#0D0D0F', // Fallback for dynamic background
  },

  headerWrapper: {
    position: 'absolute',
    top:      0,
    left:     0,
    right:    0,
    zIndex:   100,
  },

  skeletonWrapper: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: 0,
  },

  listHeader: {
    marginBottom: 6,
  },

  separator: {
    marginHorizontal: 16,
    height:            0.5,
    backgroundColor:  'rgba(255,255,255,0.08)',
    marginBottom:      8,
  },

  footer: {
    paddingVertical: 20,
    alignItems:      'center',
  },
});
