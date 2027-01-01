package androidx.webkit;
import java.util.*;
public interface ProfileStore {
 static ProfileStore getInstance(){return new ProfileStore(){};}
 default List<String> getAllProfileNames(){return new ArrayList<>();}
 default boolean deleteProfile(String name){return true;}
}
